import { Op, UniqueConstraintError } from 'sequelize';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { z } from 'zod';

import { config } from '@/config';
import { sequelize } from '@/database/sequelize';
import { userRepository } from '@/database/repositories/user.repository';
import { emailTokenRepository } from '@/database/repositories/email-token.repository';
import { refreshTokenRepository } from '@/database/repositories/refresh-token.repository';
import { authTokenHelper } from '@/helpers/auth-token.helper';
import { passwordHelper } from '@/helpers/password.helper';
import { secureTokenHelper } from '@/helpers/secure-token.helper';
import { mailQueueHelper } from '@/helpers/mail-queue.helper';
import { guestTokenHelper } from '@/helpers/guest-token.helper';
import { googleOAuthHelper } from '@/helpers/google-oauth.helper';
import { identityHelper } from '@/helpers/identity.helper';
import { buildGuestPlayerId } from '@/types/player-identity';
import {
    DISPLAY_NAME_MAX_LENGTH,
    DISPLAY_NAME_MIN_LENGTH,
    DISPLAY_NAME_PATTERN,
    EMAIL_MAX_LENGTH,
    PASSWORD_MAX_BYTES,
    PASSWORD_MIN_LENGTH,
    User,
} from '@/entities/user.entity';
import { EmailTokenPurpose } from '@/entities/email-token.entity';
import { Services } from '@/services/types';
import {
    IUserRepository,
    UserUniqueConstraint,
} from '@/services/types/interfaces/repositories/user.repository';
import { IEmailTokenRepository } from '@/services/types/interfaces/repositories/email-token.repository';
import { IRefreshTokenRepository } from '@/services/types/interfaces/repositories/refresh-token.repository';
import { RepositoryQueryMethodOptions } from '@/services/types/interfaces/repositories/shared/types';
import { generateId } from '@/utils/generate-id';
import { logger } from '@/utils/logger';

class AuthService {
    private readonly EMAIL_VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
    private readonly REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
    private readonly PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
    private readonly EMAIL_RESEND_COOLDOWN_MS = 60 * 1000;

    private readonly LOGIN_MAX_FAILED_ATTEMPTS = 5;
    private readonly LOGIN_FAILED_ATTEMPTS_WINDOW_SECONDS = 15 * 60;

    private readonly userRepository: IUserRepository = userRepository;
    private readonly emailTokenRepository: IEmailTokenRepository = emailTokenRepository;
    private readonly refreshTokenRepository: IRefreshTokenRepository = refreshTokenRepository;

    private readonly loginFailedAttemptsLimiter = new RateLimiterMemory({
        points: this.LOGIN_MAX_FAILED_ATTEMPTS,
        duration: this.LOGIN_FAILED_ATTEMPTS_WINDOW_SECONDS,
    });

    private mapUserData = (user: User): Services.Responses.AuthUserData => ({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
    });

    private buildFrontendLink = ({
        pathname,
        token,
    }: {
        pathname: string;
        token: string;
    }): string => {
        const url = new URL(config.FRONTEND_BASE_URL);
        url.pathname = pathname;
        url.searchParams.set('token', token);

        return url.toString();
    };

    private enqueueEmailInBackground = ({
        enqueuePromise,
        context,
    }: {
        enqueuePromise: Promise<void>;
        context: string;
    }): void => {
        enqueuePromise.catch((error: unknown) => {
            logger.error(`${context} -> Failed to enqueue email:`);
            logger.error(error);
        });
    };

    private getUniqueConstraintName = (error: UniqueConstraintError): string | null => {
        const { original } = error;

        if ('constraint' in original && typeof original.constraint === 'string') {
            return original.constraint;
        }

        return null;
    };

    private createEmailToken = async (
        {
            userId,
            purpose,
            ttlMs,
            now,
        }: { userId: string; purpose: EmailTokenPurpose; ttlMs: number; now: Date },
        { transaction }: RepositoryQueryMethodOptions = {},
    ): Promise<string> => {
        await this.emailTokenRepository.delete({
            where: { user_id: userId, purpose, used_at: null },
            transaction,
        });

        const token = secureTokenHelper.generateToken();

        await this.emailTokenRepository.create(
            {
                user_id: userId,
                token_hash: secureTokenHelper.hashToken({ token }),
                purpose,
                expires_at: new Date(now.getTime() + ttlMs),
            },
            { transaction },
        );

        return token;
    };

    private createSession = async (
        { user, familyId, now }: { user: User; familyId: string; now: Date },
        { transaction }: RepositoryQueryMethodOptions = {},
    ): Promise<Services.Responses.AuthSessionData> => {
        const refreshToken = secureTokenHelper.generateToken();
        const refreshTokenExpiresAt = new Date(now.getTime() + this.REFRESH_TOKEN_TTL_MS);

        await this.refreshTokenRepository.create(
            {
                user_id: user.id,
                token_hash: secureTokenHelper.hashToken({ token: refreshToken }),
                family_id: familyId,
                expires_at: refreshTokenExpiresAt,
            },
            { transaction },
        );

        const { token: accessToken, expiresAt: accessTokenExpiresAt } = authTokenHelper.issueToken({
            id: user.id,
            displayName: user.displayName,
        });

        return {
            accessToken,
            accessTokenExpiresAt,
            refreshToken,
            refreshTokenExpiresAt,
        };
    };

    private revokeRefreshTokenFamily = async (
        { familyId, now }: { familyId: string; now: Date },
        { transaction }: RepositoryQueryMethodOptions = {},
    ): Promise<void> => {
        await this.refreshTokenRepository.update(
            { revoked_at: now },
            { where: { family_id: familyId, revoked_at: null }, transaction },
        );
    };

    private validateRegisterParams = (
        params: Services.Params.RegisterDTO,
    ):
        | { success: true; data: Services.Params.RegisterDTO }
        | Services.Responses.RegisterErrorDTO => {
        const emailSchema = z
            .string()
            .trim()
            .toLowerCase()
            .pipe(z.email().max(EMAIL_MAX_LENGTH));

        const displayNameSchema = z
            .string()
            .trim()
            .min(DISPLAY_NAME_MIN_LENGTH)
            .max(DISPLAY_NAME_MAX_LENGTH)
            .regex(DISPLAY_NAME_PATTERN);

        const passwordSchema = z
            .string()
            .min(PASSWORD_MIN_LENGTH)
            .refine((password) => Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_BYTES);

        const emailParseResult = emailSchema.safeParse(params.email);

        if (!emailParseResult.success) {
            return {
                success: false,
                data: Services.Responses.RegisterErrorCode.INVALID_EMAIL,
            };
        }

        const displayNameParseResult = displayNameSchema.safeParse(params.displayName);

        if (!displayNameParseResult.success) {
            return {
                success: false,
                data: Services.Responses.RegisterErrorCode.INVALID_DISPLAY_NAME,
            };
        }

        const passwordParseResult = passwordSchema.safeParse(params.password);

        if (!passwordParseResult.success) {
            return {
                success: false,
                data: Services.Responses.RegisterErrorCode.INVALID_PASSWORD,
            };
        }

        return {
            success: true,
            data: {
                email: emailParseResult.data,
                displayName: displayNameParseResult.data,
                password: passwordParseResult.data,
            },
        };
    };

    register = async (
        params: Services.Params.RegisterDTO,
    ): Promise<Services.Responses.RegisterDTO> => {
        const validateParamsResult = this.validateRegisterParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { email, displayName, password } = validateParamsResult.data;

        const passwordHash = await passwordHelper.hashPassword({ password });
        const now = new Date();

        let registrationResult: { user: User; verificationToken: string };

        try {
            registrationResult = await sequelize.transaction(async (transaction) => {
                const user = await this.userRepository.create(
                    {
                        email,
                        display_name: displayName,
                        password_hash: passwordHash,
                    },
                    { transaction },
                );

                const verificationToken = await this.createEmailToken(
                    {
                        userId: user.id,
                        purpose: EmailTokenPurpose.VERIFY_EMAIL,
                        ttlMs: this.EMAIL_VERIFICATION_TOKEN_TTL_MS,
                        now,
                    },
                    { transaction },
                );

                return { user, verificationToken };
            });
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                const constraintName = this.getUniqueConstraintName(error);

                if (constraintName === UserUniqueConstraint.EMAIL) {
                    return {
                        success: false,
                        data: Services.Responses.RegisterErrorCode.EMAIL_TAKEN,
                    };
                }

                if (constraintName === UserUniqueConstraint.DISPLAY_NAME) {
                    return {
                        success: false,
                        data: Services.Responses.RegisterErrorCode.DISPLAY_NAME_TAKEN,
                    };
                }
            }

            throw error;
        }

        const { user, verificationToken } = registrationResult;

        this.enqueueEmailInBackground({
            enqueuePromise: mailQueueHelper.enqueueEmailVerification({
                to: user.email,
                displayName: user.displayName,
                link: this.buildFrontendLink({
                    pathname: '/verify-email',
                    token: verificationToken,
                }),
            }),
            context: 'register',
        });

        return {
            success: true,
            data: this.mapUserData(user),
        };
    };

    private validateVerifyEmailParams = (
        params: Services.Params.VerifyEmailDTO,
    ):
        | { success: true; data: Services.Params.VerifyEmailDTO }
        | Services.Responses.VerifyEmailErrorDTO => {
        const tokenSchema = z
            .string()
            .length(43)
            .regex(/^[A-Za-z0-9_-]+$/);

        const tokenParseResult = tokenSchema.safeParse(params.token);

        if (!tokenParseResult.success) {
            return {
                success: false,
                data: Services.Responses.VerifyEmailErrorCode.INVALID_TOKEN,
            };
        }

        return {
            success: true,
            data: {
                token: tokenParseResult.data,
            },
        };
    };

    verifyEmail = async (
        params: Services.Params.VerifyEmailDTO,
    ): Promise<Services.Responses.VerifyEmailDTO> => {
        const validateParamsResult = this.validateVerifyEmailParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { token } = validateParamsResult.data;

        const tokenHash = secureTokenHelper.hashToken({ token });
        const now = new Date();

        return sequelize.transaction(
            async (transaction): Promise<Services.Responses.VerifyEmailDTO> => {
                const emailToken = await this.emailTokenRepository.findOne({
                    where: { token_hash: tokenHash, purpose: EmailTokenPurpose.VERIFY_EMAIL },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (emailToken === null || !emailToken.isUsable({ now })) {
                    return {
                        success: false,
                        data: Services.Responses.VerifyEmailErrorCode.INVALID_TOKEN,
                    };
                }

                await this.emailTokenRepository.update(
                    { used_at: now },
                    { where: { id: emailToken.id }, transaction },
                );

                await this.userRepository.update(
                    { email_verified_at: now },
                    { where: { id: emailToken.userId, email_verified_at: null }, transaction },
                );

                return {
                    success: true,
                    data: null,
                };
            },
        );
    };

    private validateLoginParams = (
        params: Services.Params.LoginDTO,
    ): { success: true; data: Services.Params.LoginDTO } | Services.Responses.LoginErrorDTO => {
        const loginParamsSchema = z.object({
            email: z.string().trim().toLowerCase().pipe(z.email().max(EMAIL_MAX_LENGTH)),
            password: z
                .string()
                .min(1)
                .refine((password) => Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_BYTES),
        });

        const paramsParseResult = loginParamsSchema.safeParse(params);

        if (!paramsParseResult.success) {
            return {
                success: false,
                data: Services.Responses.LoginErrorCode.INVALID_CREDENTIALS,
            };
        }

        return {
            success: true,
            data: paramsParseResult.data,
        };
    };

    login = async (params: Services.Params.LoginDTO): Promise<Services.Responses.LoginDTO> => {
        const validateParamsResult = this.validateLoginParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { email, password } = validateParamsResult.data;

        const failedAttempts = await this.loginFailedAttemptsLimiter.get(email);

        if (
            failedAttempts !== null &&
            failedAttempts.consumedPoints >= this.LOGIN_MAX_FAILED_ATTEMPTS
        ) {
            return {
                success: false,
                data: Services.Responses.LoginErrorCode.TOO_MANY_ATTEMPTS,
            };
        }

        const user = await this.userRepository.findOne({ where: { email } });

        const isPasswordValid = await passwordHelper.verifyPassword({
            password,
            passwordHash: user?.passwordHash ?? null,
        });

        if (user === null || !isPasswordValid) {
            await this.loginFailedAttemptsLimiter.penalty(email);

            return {
                success: false,
                data: Services.Responses.LoginErrorCode.INVALID_CREDENTIALS,
            };
        }

        if (!user.isEmailVerified) {
            return {
                success: false,
                data: Services.Responses.LoginErrorCode.EMAIL_NOT_VERIFIED,
            };
        }

        await this.loginFailedAttemptsLimiter.delete(email);

        const session = await this.createSession({
            user,
            familyId: generateId(),
            now: new Date(),
        });

        return {
            success: true,
            data: {
                user: this.mapUserData(user),
                session,
            },
        };
    };

    private validateRefreshParams = (
        params: Services.Params.RefreshDTO,
    ): { success: true; data: Services.Params.RefreshDTO } | Services.Responses.RefreshErrorDTO => {
        const refreshParamsSchema = z.object({
            refreshToken: z
                .string()
                .length(43)
                .regex(/^[A-Za-z0-9_-]+$/),
        });

        const paramsParseResult = refreshParamsSchema.safeParse(params);

        if (!paramsParseResult.success) {
            return {
                success: false,
                data: Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN,
            };
        }

        return {
            success: true,
            data: paramsParseResult.data,
        };
    };

    refresh = async (
        params: Services.Params.RefreshDTO,
    ): Promise<Services.Responses.RefreshDTO> => {
        const validateParamsResult = this.validateRefreshParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { refreshToken } = validateParamsResult.data;

        const tokenHash = secureTokenHelper.hashToken({ token: refreshToken });
        const now = new Date();

        return sequelize.transaction(
            async (transaction): Promise<Services.Responses.RefreshDTO> => {
                const storedRefreshToken = await this.refreshTokenRepository.findOne({
                    where: { token_hash: tokenHash },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (storedRefreshToken === null) {
                    return {
                        success: false,
                        data: Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN,
                    };
                }

                if (storedRefreshToken.isRevoked) {
                    logger.warn(
                        `refresh -> Reuse of a revoked refresh token detected, revoking the token family of user ${storedRefreshToken.userId}`,
                    );

                    await this.revokeRefreshTokenFamily(
                        { familyId: storedRefreshToken.familyId, now },
                        { transaction },
                    );

                    return {
                        success: false,
                        data: Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN,
                    };
                }

                if (storedRefreshToken.isExpired({ now })) {
                    return {
                        success: false,
                        data: Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN,
                    };
                }

                const user = await this.userRepository.findOne({
                    where: { id: storedRefreshToken.userId },
                    transaction,
                });

                if (user === null) {
                    return {
                        success: false,
                        data: Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN,
                    };
                }

                await this.refreshTokenRepository.update(
                    { revoked_at: now },
                    { where: { id: storedRefreshToken.id }, transaction },
                );

                const session = await this.createSession(
                    { user, familyId: storedRefreshToken.familyId, now },
                    { transaction },
                );

                return {
                    success: true,
                    data: {
                        user: this.mapUserData(user),
                        session,
                    },
                };
            },
        );
    };

    getMe = async ({ userId }: Services.Params.GetMeDTO): Promise<Services.Responses.GetMeDTO> => {
        const user = await this.userRepository.findOne({ where: { id: userId } });

        if (user === null) {
            return {
                success: false,
                data: Services.Responses.GetMeErrorCode.USER_NOT_FOUND,
            };
        }

        return {
            success: true,
            data: this.mapUserData(user),
        };
    };

    private isEmailCooldownActive = async (
        { userId, purpose, now }: { userId: string; purpose: EmailTokenPurpose; now: Date },
        { transaction }: RepositoryQueryMethodOptions = {},
    ): Promise<boolean> => {
        const lastEmailToken = await this.emailTokenRepository.findOne({
            where: { user_id: userId, purpose },
            order: [['created_at', 'DESC']],
            transaction,
        });

        if (lastEmailToken === null) {
            return false;
        }

        return now.getTime() - lastEmailToken.createdAt.getTime() < this.EMAIL_RESEND_COOLDOWN_MS;
    };

    private parseEmail = (email: string): string | null => {
        const emailSchema = z
            .string()
            .trim()
            .toLowerCase()
            .pipe(z.email().max(EMAIL_MAX_LENGTH));

        const emailParseResult = emailSchema.safeParse(email);

        return emailParseResult.success ? emailParseResult.data : null;
    };

    private parseDisplayName = (displayName: string): string | null => {
        const displayNameSchema = z
            .string()
            .trim()
            .min(DISPLAY_NAME_MIN_LENGTH)
            .max(DISPLAY_NAME_MAX_LENGTH)
            .regex(DISPLAY_NAME_PATTERN);

        const displayNameParseResult = displayNameSchema.safeParse(displayName);

        return displayNameParseResult.success ? displayNameParseResult.data : null;
    };

    private parsePassword = (password: string): string | null => {
        const passwordSchema = z
            .string()
            .min(PASSWORD_MIN_LENGTH)
            .refine((value) => Buffer.byteLength(value, 'utf8') <= PASSWORD_MAX_BYTES);

        const passwordParseResult = passwordSchema.safeParse(password);

        return passwordParseResult.success ? passwordParseResult.data : null;
    };

    logout = async ({ refreshToken }: Services.Params.LogoutDTO): Promise<Services.Responses.LogoutDTO> => {
        if (refreshToken === null) {
            return {
                success: true,
                data: null,
            };
        }

        const storedRefreshToken = await this.refreshTokenRepository.findOne({
            where: { token_hash: secureTokenHelper.hashToken({ token: refreshToken }) },
        });

        if (storedRefreshToken !== null) {
            await this.revokeRefreshTokenFamily({
                familyId: storedRefreshToken.familyId,
                now: new Date(),
            });
        }

        return {
            success: true,
            data: null,
        };
    };

    resendVerification = async (
        params: Services.Params.ResendVerificationDTO,
    ): Promise<Services.Responses.ResendVerificationDTO> => {
        const email = this.parseEmail(params.email);

        if (email === null) {
            return {
                success: true,
                data: null,
            };
        }

        const now = new Date();

        const verificationEmail = await sequelize.transaction(async (transaction) => {
            const user = await this.userRepository.findOne({
                where: { email },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (user === null || user.isEmailVerified) {
                return null;
            }

            const isCooldownActive = await this.isEmailCooldownActive(
                { userId: user.id, purpose: EmailTokenPurpose.VERIFY_EMAIL, now },
                { transaction },
            );

            if (isCooldownActive) {
                return null;
            }

            const token = await this.createEmailToken(
                {
                    userId: user.id,
                    purpose: EmailTokenPurpose.VERIFY_EMAIL,
                    ttlMs: this.EMAIL_VERIFICATION_TOKEN_TTL_MS,
                    now,
                },
                { transaction },
            );

            return { user, token };
        });

        if (verificationEmail !== null) {
            this.enqueueEmailInBackground({
                enqueuePromise: mailQueueHelper.enqueueEmailVerification({
                    to: verificationEmail.user.email,
                    displayName: verificationEmail.user.displayName,
                    link: this.buildFrontendLink({
                        pathname: '/verify-email',
                        token: verificationEmail.token,
                    }),
                }),
                context: 'resendVerification',
            });
        }

        return {
            success: true,
            data: null,
        };
    };

    requestPasswordReset = async (
        params: Services.Params.RequestPasswordResetDTO,
    ): Promise<Services.Responses.RequestPasswordResetDTO> => {
        const email = this.parseEmail(params.email);

        if (email === null) {
            return {
                success: true,
                data: null,
            };
        }

        const now = new Date();

        const passwordResetEmail = await sequelize.transaction(async (transaction) => {
            const user = await this.userRepository.findOne({
                where: { email },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (user === null) {
                return null;
            }

            const isCooldownActive = await this.isEmailCooldownActive(
                { userId: user.id, purpose: EmailTokenPurpose.RESET_PASSWORD, now },
                { transaction },
            );

            if (isCooldownActive) {
                return null;
            }

            const token = await this.createEmailToken(
                {
                    userId: user.id,
                    purpose: EmailTokenPurpose.RESET_PASSWORD,
                    ttlMs: this.PASSWORD_RESET_TOKEN_TTL_MS,
                    now,
                },
                { transaction },
            );

            return { user, token };
        });

        if (passwordResetEmail !== null) {
            this.enqueueEmailInBackground({
                enqueuePromise: mailQueueHelper.enqueuePasswordReset({
                    to: passwordResetEmail.user.email,
                    displayName: passwordResetEmail.user.displayName,
                    link: this.buildFrontendLink({
                        pathname: '/reset-password',
                        token: passwordResetEmail.token,
                    }),
                }),
                context: 'requestPasswordReset',
            });
        }

        return {
            success: true,
            data: null,
        };
    };

    private validateConfirmPasswordResetParams = (
        params: Services.Params.ConfirmPasswordResetDTO,
    ):
        | { success: true; data: Services.Params.ConfirmPasswordResetDTO }
        | Services.Responses.ConfirmPasswordResetErrorDTO => {
        const tokenSchema = z
            .string()
            .length(43)
            .regex(/^[A-Za-z0-9_-]+$/);

        const tokenParseResult = tokenSchema.safeParse(params.token);

        if (!tokenParseResult.success) {
            return {
                success: false,
                data: Services.Responses.ConfirmPasswordResetErrorCode.INVALID_TOKEN,
            };
        }

        const password = this.parsePassword(params.password);

        if (password === null) {
            return {
                success: false,
                data: Services.Responses.ConfirmPasswordResetErrorCode.INVALID_PASSWORD,
            };
        }

        return {
            success: true,
            data: {
                token: tokenParseResult.data,
                password,
            },
        };
    };

    confirmPasswordReset = async (
        params: Services.Params.ConfirmPasswordResetDTO,
    ): Promise<Services.Responses.ConfirmPasswordResetDTO> => {
        const validateParamsResult = this.validateConfirmPasswordResetParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { token, password } = validateParamsResult.data;

        const passwordHash = await passwordHelper.hashPassword({ password });
        const tokenHash = secureTokenHelper.hashToken({ token });
        const now = new Date();

        return sequelize.transaction(
            async (transaction): Promise<Services.Responses.ConfirmPasswordResetDTO> => {
                const emailToken = await this.emailTokenRepository.findOne({
                    where: { token_hash: tokenHash, purpose: EmailTokenPurpose.RESET_PASSWORD },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                });

                if (emailToken === null || !emailToken.isUsable({ now })) {
                    return {
                        success: false,
                        data: Services.Responses.ConfirmPasswordResetErrorCode.INVALID_TOKEN,
                    };
                }

                await this.emailTokenRepository.update(
                    { used_at: now },
                    { where: { id: emailToken.id }, transaction },
                );

                await this.userRepository.update(
                    { password_hash: passwordHash },
                    { where: { id: emailToken.userId }, transaction },
                );

                await this.userRepository.update(
                    { email_verified_at: now },
                    { where: { id: emailToken.userId, email_verified_at: null }, transaction },
                );

                await this.refreshTokenRepository.update(
                    { revoked_at: now },
                    { where: { user_id: emailToken.userId, revoked_at: null }, transaction },
                );

                return {
                    success: true,
                    data: null,
                };
            },
        );
    };

    loginAsGuest = async (
        params: Services.Params.LoginAsGuestDTO,
    ): Promise<Services.Responses.LoginAsGuestDTO> => {
        const displayName = this.parseDisplayName(params.displayName);

        if (displayName === null) {
            return {
                success: false,
                data: Services.Responses.LoginAsGuestErrorCode.INVALID_DISPLAY_NAME,
            };
        }

        const guestId = generateId();

        const { token, expiresAt } = guestTokenHelper.issueToken({ guestId, displayName });

        return {
            success: true,
            data: {
                guest: {
                    id: buildGuestPlayerId(guestId),
                    displayName,
                },
                guestToken: token,
                guestTokenExpiresAt: expiresAt,
            },
        };
    };

    private suggestDisplayName = ({ name, email }: { name: string | null; email: string }): string => {
        const sanitize = (value: string): string =>
            value
                .replace(/[^\p{L}\p{N}_. -]/gu, '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, DISPLAY_NAME_MAX_LENGTH)
                .trim();

        const candidates = [sanitize(name ?? ''), sanitize(email.split('@')[0] ?? '')];

        return (
            candidates.find((candidate) => this.parseDisplayName(candidate) !== null) ?? 'Игрок'
        );
    };

    private signInUser = async (user: User): Promise<Services.Responses.AuthUserWithSessionData> => {
        const session = await this.createSession({
            user,
            familyId: generateId(),
            now: new Date(),
        });

        return {
            user: this.mapUserData(user),
            session,
        };
    };

    googleSignIn = async ({
        code,
        codeVerifier,
    }: Services.Params.GoogleSignInDTO): Promise<Services.Responses.GoogleSignInDTO> => {
        const exchangeResult = await googleOAuthHelper.exchangeCode({ code, codeVerifier });

        if (!exchangeResult.success) {
            return {
                success: false,
                data: Services.Responses.GoogleSignInErrorCode.GOOGLE_AUTH_FAILED,
            };
        }

        const { googleId, isEmailVerified, name } = exchangeResult.data;

        if (!isEmailVerified) {
            return {
                success: false,
                data: Services.Responses.GoogleSignInErrorCode.GOOGLE_EMAIL_NOT_VERIFIED,
            };
        }

        const email = exchangeResult.data.email.trim().toLowerCase();
        const now = new Date();

        const existingUser = await sequelize.transaction(async (transaction) => {
            const userByGoogleId = await this.userRepository.findOne({
                where: { google_id: googleId },
                transaction,
            });

            if (userByGoogleId !== null) {
                return userByGoogleId;
            }

            const userByEmail = await this.userRepository.findOne({
                where: { email },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (userByEmail === null) {
                return null;
            }

            await this.userRepository.update(
                {
                    google_id: googleId,
                    email_verified_at: userByEmail.emailVerifiedAt ?? now,
                    password_hash: userByEmail.isEmailVerified ? userByEmail.passwordHash : null,
                },
                { where: { id: userByEmail.id }, transaction },
            );

            return userByEmail;
        });

        if (existingUser !== null) {
            return {
                success: true,
                data: {
                    type: Services.Responses.GoogleSignInResultType.SIGNED_IN,
                    ...(await this.signInUser(existingUser)),
                },
            };
        }

        const suggestedDisplayName = this.suggestDisplayName({ name, email });

        try {
            const createdUser = await this.userRepository.create({
                email,
                display_name: suggestedDisplayName,
                google_id: googleId,
                email_verified_at: now,
            });

            return {
                success: true,
                data: {
                    type: Services.Responses.GoogleSignInResultType.SIGNED_IN,
                    ...(await this.signInUser(createdUser)),
                },
            };
        } catch (error) {
            if (
                error instanceof UniqueConstraintError &&
                this.getUniqueConstraintName(error) === UserUniqueConstraint.DISPLAY_NAME
            ) {
                return {
                    success: true,
                    data: {
                        type: Services.Responses.GoogleSignInResultType.DISPLAY_NAME_REQUIRED,
                        signupToken: googleOAuthHelper.issueSignupToken({ googleId, email }),
                        signupTokenExpiresAt: new Date(
                            now.getTime() + googleOAuthHelper.SIGNUP_TOKEN_TTL_MS,
                        ),
                        suggestedDisplayName,
                    },
                };
            }

            if (error instanceof UniqueConstraintError) {
                return {
                    success: false,
                    data: Services.Responses.GoogleSignInErrorCode.GOOGLE_AUTH_FAILED,
                };
            }

            throw error;
        }
    };

    completeGoogleSignup = async (
        params: Services.Params.CompleteGoogleSignupDTO,
    ): Promise<Services.Responses.CompleteGoogleSignupDTO> => {
        const signupTokenPayload = googleOAuthHelper.verifySignupToken({
            token: params.signupToken,
        });

        if (signupTokenPayload === null) {
            return {
                success: false,
                data: Services.Responses.CompleteGoogleSignupErrorCode.INVALID_SIGNUP_TOKEN,
            };
        }

        const displayName = this.parseDisplayName(params.displayName);

        if (displayName === null) {
            return {
                success: false,
                data: Services.Responses.CompleteGoogleSignupErrorCode.INVALID_DISPLAY_NAME,
            };
        }

        try {
            const user = await this.userRepository.create({
                email: signupTokenPayload.email,
                display_name: displayName,
                google_id: signupTokenPayload.googleId,
                email_verified_at: new Date(),
            });

            return {
                success: true,
                data: await this.signInUser(user),
            };
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                const constraintName = this.getUniqueConstraintName(error);

                if (constraintName === UserUniqueConstraint.DISPLAY_NAME) {
                    return {
                        success: false,
                        data: Services.Responses.CompleteGoogleSignupErrorCode.DISPLAY_NAME_TAKEN,
                    };
                }

                if (constraintName === UserUniqueConstraint.EMAIL) {
                    return {
                        success: false,
                        data: Services.Responses.CompleteGoogleSignupErrorCode.EMAIL_TAKEN,
                    };
                }

                return {
                    success: false,
                    data: Services.Responses.CompleteGoogleSignupErrorCode.INVALID_SIGNUP_TOKEN,
                };
            }

            throw error;
        }
    };

    getCurrentIdentity = async ({
        accessToken,
        refreshToken,
        guestToken,
    }: Services.Params.GetCurrentIdentityDTO): Promise<Services.Responses.GetCurrentIdentityDTO> => {
        const userIdentity = identityHelper.resolveUser(accessToken);

        if (userIdentity !== null && userIdentity.userId !== null) {
            const getMeResult = await this.getMe({ userId: userIdentity.userId });

            if (!getMeResult.success) {
                return {
                    success: false,
                    data: Services.Responses.GetCurrentIdentityErrorCode.UNAUTHENTICATED,
                };
            }

            return {
                success: true,
                data: {
                    type: Services.Responses.CurrentIdentityType.USER,
                    user: getMeResult.data,
                },
            };
        }

        if (refreshToken !== null) {
            return {
                success: false,
                data: Services.Responses.GetCurrentIdentityErrorCode.UNAUTHENTICATED,
            };
        }

        const guestIdentity = identityHelper.resolveGuest(guestToken);

        if (guestIdentity === null) {
            return {
                success: false,
                data: Services.Responses.GetCurrentIdentityErrorCode.UNAUTHENTICATED,
            };
        }

        return {
            success: true,
            data: {
                type: Services.Responses.CurrentIdentityType.GUEST,
                guest: {
                    id: guestIdentity.id,
                    displayName: guestIdentity.displayName,
                },
            },
        };
    };

    deleteExpiredTokens = async (): Promise<Services.Responses.DeleteExpiredTokensDTO> => {
        const now = new Date();

        const deletedRefreshTokensCount = await this.refreshTokenRepository.delete({
            where: { expires_at: { [Op.lt]: now } },
        });

        const deletedEmailTokensCount = await this.emailTokenRepository.delete({
            where: { expires_at: { [Op.lt]: now } },
        });

        return {
            success: true,
            data: {
                deletedRefreshTokensCount,
                deletedEmailTokensCount,
            },
        };
    };
}

export const authService = new AuthService();
