import { RequestHandler, Response } from 'express';

import { config } from '@/config';
import {
    ACCESS_TOKEN_COOKIE_NAME,
    GOOGLE_COOKIE_PATH,
    GOOGLE_OAUTH_STATE_COOKIE_NAME,
    GOOGLE_SIGNUP_COOKIE_NAME,
    GUEST_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_COOKIE_PATH,
} from '@/constants';
import { authService } from '@/services/auth.service';
import { Services } from '@/services/types';
import { assertNever } from '@/utils/assert-never';
import { Controllers } from '@/controllers/types';
import { SharedErrorCode } from '@/controllers/types/dto/responses/shared/shared.response';
import { googleOAuthHelper } from '@/helpers/google-oauth.helper';
import { identityHelper } from '@/helpers/identity.helper';
import { secureTokenHelper } from '@/helpers/secure-token.helper';

class AuthController {
    private baseCookieOptions = () =>
        ({
            httpOnly: true,
            secure: config.NODE_ENV === 'production',
            sameSite: 'strict',
        }) as const;

    private buildFrontendUrl = (pathname: string, query: Record<string, string> = {}): string => {
        const url = new URL(pathname, config.FRONTEND_BASE_URL);

        Object.entries(query).forEach(([key, value]) => {
            url.searchParams.set(key, value);
        });

        return url.toString();
    };

    private setSessionCookies = (
        res: Response,
        session: Services.Responses.AuthSessionData,
    ): void => {
        const now = Date.now();

        res.cookie(ACCESS_TOKEN_COOKIE_NAME, session.accessToken, {
            ...this.baseCookieOptions(),
            path: '/',
            maxAge: session.accessTokenExpiresAt.getTime() - now,
        });

        res.cookie(REFRESH_TOKEN_COOKIE_NAME, session.refreshToken, {
            ...this.baseCookieOptions(),
            path: REFRESH_TOKEN_COOKIE_PATH,
            maxAge: session.refreshTokenExpiresAt.getTime() - now,
        });
    };

    private clearSessionCookies = (res: Response): void => {
        res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, {
            ...this.baseCookieOptions(),
            path: '/',
        });

        res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
            ...this.baseCookieOptions(),
            path: REFRESH_TOKEN_COOKIE_PATH,
        });
    };

    private getRefreshTokenFromCookies = (cookies: Record<string, unknown>): string | null => {
        const refreshToken = cookies[REFRESH_TOKEN_COOKIE_NAME];

        if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
            return null;
        }

        return refreshToken;
    };

    register: RequestHandler<
        unknown,
        Controllers.Responses.RegisterResponse,
        Controllers.Params.RegisterBodyDTO
    > = async (req, res) => {
        const { email, displayName, password } = req.body;

        const registerResult = await authService.register({ email, displayName, password });

        if (!registerResult.success) {
            const errorCode = registerResult.data;

            if (errorCode === Services.Responses.RegisterErrorCode.INVALID_EMAIL) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.RegisterErrorCode.INVALID_EMAIL },
                });
                return;
            }

            if (errorCode === Services.Responses.RegisterErrorCode.INVALID_DISPLAY_NAME) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.RegisterErrorCode.INVALID_DISPLAY_NAME },
                });
                return;
            }

            if (errorCode === Services.Responses.RegisterErrorCode.INVALID_PASSWORD) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.RegisterErrorCode.INVALID_PASSWORD },
                });
                return;
            }

            if (errorCode === Services.Responses.RegisterErrorCode.EMAIL_TAKEN) {
                res.status(409).send({
                    success: false,
                    error: { code: Controllers.Responses.RegisterErrorCode.EMAIL_TAKEN },
                });
                return;
            }

            if (errorCode === Services.Responses.RegisterErrorCode.DISPLAY_NAME_TAKEN) {
                res.status(409).send({
                    success: false,
                    error: { code: Controllers.Responses.RegisterErrorCode.DISPLAY_NAME_TAKEN },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const user = registerResult.data;

        res.status(200).send({
            success: true,
            result: {
                id: user.id,
                email: user.email,
                displayName: user.displayName,
            },
        });
    };

    verifyEmail: RequestHandler<
        unknown,
        Controllers.Responses.VerifyEmailResponse,
        Controllers.Params.VerifyEmailBodyDTO
    > = async (req, res) => {
        const { token } = req.body;

        const verifyEmailResult = await authService.verifyEmail({ token });

        if (!verifyEmailResult.success) {
            const errorCode = verifyEmailResult.data;

            if (errorCode === Services.Responses.VerifyEmailErrorCode.INVALID_TOKEN) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.VerifyEmailErrorCode.INVALID_TOKEN },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        res.status(200).send({
            success: true,
            result: null,
        });
    };

    login: RequestHandler<
        unknown,
        Controllers.Responses.LoginResponse,
        Controllers.Params.LoginBodyDTO
    > = async (req, res) => {
        const { email, password } = req.body;

        const loginResult = await authService.login({ email, password });

        if (!loginResult.success) {
            const errorCode = loginResult.data;

            if (errorCode === Services.Responses.LoginErrorCode.TOO_MANY_ATTEMPTS) {
                res.status(429).send({
                    success: false,
                    error: { code: SharedErrorCode.TOO_MANY_REQUESTS },
                });
                return;
            }

            if (errorCode === Services.Responses.LoginErrorCode.INVALID_CREDENTIALS) {
                res.status(401).send({
                    success: false,
                    error: { code: Controllers.Responses.LoginErrorCode.INVALID_CREDENTIALS },
                });
                return;
            }

            if (errorCode === Services.Responses.LoginErrorCode.EMAIL_NOT_VERIFIED) {
                res.status(403).send({
                    success: false,
                    error: { code: Controllers.Responses.LoginErrorCode.EMAIL_NOT_VERIFIED },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const { user, session } = loginResult.data;

        this.setSessionCookies(res, session);

        res.status(200).send({
            success: true,
            result: {
                id: user.id,
                email: user.email,
                displayName: user.displayName,
            },
        });
    };

    getMe: RequestHandler<unknown, Controllers.Responses.GetMeResponse> = async (req, res) => {
        const getCurrentIdentityResult = await authService.getCurrentIdentity(
            identityHelper.readSessionCookies(req.cookies),
        );

        if (!getCurrentIdentityResult.success) {
            const errorCode = getCurrentIdentityResult.data;

            if (errorCode === Services.Responses.GetCurrentIdentityErrorCode.UNAUTHENTICATED) {
                res.status(401).send({
                    success: false,
                    error: { code: SharedErrorCode.UNAUTHORIZED },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const identity = getCurrentIdentityResult.data;

        if (identity.type === Services.Responses.CurrentIdentityType.USER) {
            res.status(200).send({
                success: true,
                result: {
                    type: Controllers.Responses.GetMeDTOType.USER,
                    id: identity.user.id,
                    email: identity.user.email,
                    displayName: identity.user.displayName,
                },
            });
            return;
        }

        if (identity.type === Services.Responses.CurrentIdentityType.GUEST) {
            res.status(200).send({
                success: true,
                result: {
                    type: Controllers.Responses.GetMeDTOType.GUEST,
                    id: identity.guest.id,
                    displayName: identity.guest.displayName,
                },
            });
            return;
        }

        assertNever(identity);
    };

    logout: RequestHandler<unknown, Controllers.Responses.LogoutResponse> = async (req, res) => {
        await authService.logout({ refreshToken: this.getRefreshTokenFromCookies(req.cookies) });

        this.clearSessionCookies(res);

        res.clearCookie(GUEST_TOKEN_COOKIE_NAME, {
            ...this.baseCookieOptions(),
            path: '/',
        });

        res.status(200).send({
            success: true,
            result: null,
        });
    };

    resendVerification: RequestHandler<
        unknown,
        Controllers.Responses.ResendVerificationResponse,
        Controllers.Params.ResendVerificationBodyDTO
    > = async (req, res) => {
        await authService.resendVerification({ email: req.body.email });

        res.status(200).send({
            success: true,
            result: null,
        });
    };

    requestPasswordReset: RequestHandler<
        unknown,
        Controllers.Responses.RequestPasswordResetResponse,
        Controllers.Params.RequestPasswordResetBodyDTO
    > = async (req, res) => {
        await authService.requestPasswordReset({ email: req.body.email });

        res.status(200).send({
            success: true,
            result: null,
        });
    };

    confirmPasswordReset: RequestHandler<
        unknown,
        Controllers.Responses.ConfirmPasswordResetResponse,
        Controllers.Params.ConfirmPasswordResetBodyDTO
    > = async (req, res) => {
        const { token, password } = req.body;

        const confirmPasswordResetResult = await authService.confirmPasswordReset({
            token,
            password,
        });

        if (!confirmPasswordResetResult.success) {
            const errorCode = confirmPasswordResetResult.data;

            if (errorCode === Services.Responses.ConfirmPasswordResetErrorCode.INVALID_TOKEN) {
                res.status(400).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.ConfirmPasswordResetErrorCode.INVALID_TOKEN,
                    },
                });
                return;
            }

            if (errorCode === Services.Responses.ConfirmPasswordResetErrorCode.INVALID_PASSWORD) {
                res.status(400).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.ConfirmPasswordResetErrorCode.INVALID_PASSWORD,
                    },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        res.status(200).send({
            success: true,
            result: null,
        });
    };

    loginAsGuest: RequestHandler<
        unknown,
        Controllers.Responses.LoginAsGuestResponse,
        Controllers.Params.LoginAsGuestBodyDTO
    > = async (req, res) => {
        const loginAsGuestResult = await authService.loginAsGuest({
            displayName: req.body.displayName,
        });

        if (!loginAsGuestResult.success) {
            const errorCode = loginAsGuestResult.data;

            if (errorCode === Services.Responses.LoginAsGuestErrorCode.INVALID_DISPLAY_NAME) {
                res.status(400).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.LoginAsGuestErrorCode.INVALID_DISPLAY_NAME,
                    },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const { guest, guestToken, guestTokenExpiresAt } = loginAsGuestResult.data;

        res.cookie(GUEST_TOKEN_COOKIE_NAME, guestToken, {
            ...this.baseCookieOptions(),
            path: '/',
            maxAge: guestTokenExpiresAt.getTime() - Date.now(),
        });

        res.status(200).send({
            success: true,
            result: {
                type: 'GUEST',
                id: guest.id,
                displayName: guest.displayName,
            },
        });
    };

    googleStart: RequestHandler = async (_req, res) => {
        const state = secureTokenHelper.generateToken();

        const { authorizationUrl, codeVerifier } =
            await googleOAuthHelper.createAuthorizationRequest({ state });

        res.cookie(GOOGLE_OAUTH_STATE_COOKIE_NAME, `${state}:${codeVerifier}`, {
            ...this.baseCookieOptions(),
            sameSite: 'lax',
            path: GOOGLE_COOKIE_PATH,
            maxAge: googleOAuthHelper.OAUTH_STATE_TTL_MS,
        });

        res.redirect(302, authorizationUrl);
    };

    googleCallback: RequestHandler = async (req, res) => {
        const storedState = identityHelper.readCookie(req.cookies, GOOGLE_OAUTH_STATE_COOKIE_NAME);

        res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE_NAME, {
            ...this.baseCookieOptions(),
            sameSite: 'lax',
            path: GOOGLE_COOKIE_PATH,
        });

        const redirectToLoginWithError = (errorCode: string): void => {
            res.redirect(302, this.buildFrontendUrl('/login', { error: errorCode }));
        };

        const { code, state } = req.query;

        if (typeof code !== 'string' || typeof state !== 'string' || storedState === null) {
            redirectToLoginWithError(Services.Responses.GoogleSignInErrorCode.GOOGLE_AUTH_FAILED);
            return;
        }

        const separatorIndex = storedState.indexOf(':');
        const expectedState = storedState.slice(0, separatorIndex);
        const codeVerifier = storedState.slice(separatorIndex + 1);

        if (separatorIndex === -1 || expectedState !== state) {
            redirectToLoginWithError(Services.Responses.GoogleSignInErrorCode.GOOGLE_AUTH_FAILED);
            return;
        }

        const googleSignInResult = await authService.googleSignIn({ code, codeVerifier });

        if (!googleSignInResult.success) {
            redirectToLoginWithError(googleSignInResult.data);
            return;
        }

        const signInData = googleSignInResult.data;

        if (signInData.type === Services.Responses.GoogleSignInResultType.SIGNED_IN) {
            this.setSessionCookies(res, signInData.session);
            res.redirect(302, this.buildFrontendUrl('/'));
            return;
        }

        if (signInData.type === Services.Responses.GoogleSignInResultType.DISPLAY_NAME_REQUIRED) {
            res.cookie(GOOGLE_SIGNUP_COOKIE_NAME, signInData.signupToken, {
                ...this.baseCookieOptions(),
                path: GOOGLE_COOKIE_PATH,
                maxAge: signInData.signupTokenExpiresAt.getTime() - Date.now(),
            });

            res.redirect(
                302,
                this.buildFrontendUrl('/auth/choose-name', {
                    suggestedName: signInData.suggestedDisplayName,
                }),
            );
            return;
        }

        assertNever(signInData);
    };

    completeGoogleSignup: RequestHandler<
        unknown,
        Controllers.Responses.CompleteGoogleSignupResponse,
        Controllers.Params.CompleteGoogleSignupBodyDTO
    > = async (req, res) => {
        const signupToken = identityHelper.readCookie(req.cookies, GOOGLE_SIGNUP_COOKIE_NAME);

        if (signupToken === null) {
            res.status(400).send({
                success: false,
                error: {
                    code: Controllers.Responses.CompleteGoogleSignupErrorCode.INVALID_SIGNUP_TOKEN,
                },
            });
            return;
        }

        const completeResult = await authService.completeGoogleSignup({
            signupToken,
            displayName: req.body.displayName,
        });

        if (!completeResult.success) {
            const errorCode = completeResult.data;

            if (
                errorCode === Services.Responses.CompleteGoogleSignupErrorCode.INVALID_SIGNUP_TOKEN
            ) {
                res.status(400).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.CompleteGoogleSignupErrorCode
                            .INVALID_SIGNUP_TOKEN,
                    },
                });
                return;
            }

            if (
                errorCode === Services.Responses.CompleteGoogleSignupErrorCode.INVALID_DISPLAY_NAME
            ) {
                res.status(400).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.CompleteGoogleSignupErrorCode
                            .INVALID_DISPLAY_NAME,
                    },
                });
                return;
            }

            if (errorCode === Services.Responses.CompleteGoogleSignupErrorCode.DISPLAY_NAME_TAKEN) {
                res.status(409).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.CompleteGoogleSignupErrorCode
                            .DISPLAY_NAME_TAKEN,
                    },
                });
                return;
            }

            if (errorCode === Services.Responses.CompleteGoogleSignupErrorCode.EMAIL_TAKEN) {
                res.status(409).send({
                    success: false,
                    error: {
                        code: Controllers.Responses.CompleteGoogleSignupErrorCode.EMAIL_TAKEN,
                    },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const { user, session } = completeResult.data;

        res.clearCookie(GOOGLE_SIGNUP_COOKIE_NAME, {
            ...this.baseCookieOptions(),
            path: GOOGLE_COOKIE_PATH,
        });

        this.setSessionCookies(res, session);

        res.status(200).send({
            success: true,
            result: {
                id: user.id,
                email: user.email,
                displayName: user.displayName,
            },
        });
    };

    refresh: RequestHandler<unknown, Controllers.Responses.RefreshResponse> = async (req, res) => {
        const refreshToken = this.getRefreshTokenFromCookies(req.cookies);

        if (refreshToken === null) {
            res.status(401).send({
                success: false,
                error: { code: SharedErrorCode.UNAUTHORIZED },
            });
            return;
        }

        const refreshResult = await authService.refresh({ refreshToken });

        if (!refreshResult.success) {
            const errorCode = refreshResult.data;

            if (errorCode === Services.Responses.RefreshErrorCode.INVALID_REFRESH_TOKEN) {
                this.clearSessionCookies(res);

                res.status(401).send({
                    success: false,
                    error: { code: SharedErrorCode.UNAUTHORIZED },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const { user, session } = refreshResult.data;

        this.setSessionCookies(res, session);

        res.status(200).send({
            success: true,
            result: {
                id: user.id,
                email: user.email,
                displayName: user.displayName,
            },
        });
    };
}

export const authController = new AuthController();
