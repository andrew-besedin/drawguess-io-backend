import { RequestHandler, Response } from 'express';

import { config } from '@/config';
import {
    ACCESS_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_COOKIE_PATH,
} from '@/constants';
import { authService } from '@/services/auth.service';
import { Services } from '@/services/types';
import { assertNever } from '@/utils/assert-never';
import { Controllers } from '@/controllers/types';
import { SharedErrorCode } from '@/controllers/types/dto/responses/shared/shared.response';
import { AuthenticatedLocals } from '@/types/authenticated-locals';

class AuthController {
    private setSessionCookies = (
        res: Response,
        session: Services.Responses.AuthSessionData,
    ): void => {
        const now = Date.now();
        const secure = config.NODE_ENV === 'production';

        res.cookie(ACCESS_TOKEN_COOKIE_NAME, session.accessToken, {
            httpOnly: true,
            secure,
            sameSite: 'lax',
            path: '/',
            maxAge: session.accessTokenExpiresAt.getTime() - now,
        });

        res.cookie(REFRESH_TOKEN_COOKIE_NAME, session.refreshToken, {
            httpOnly: true,
            secure,
            sameSite: 'lax',
            path: REFRESH_TOKEN_COOKIE_PATH,
            maxAge: session.refreshTokenExpiresAt.getTime() - now,
        });
    };

    private clearSessionCookies = (res: Response): void => {
        const secure = config.NODE_ENV === 'production';

        res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, {
            httpOnly: true,
            secure,
            sameSite: 'lax',
            path: '/',
        });

        res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
            httpOnly: true,
            secure,
            sameSite: 'lax',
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

    getMe: RequestHandler<
        unknown,
        Controllers.Responses.GetMeResponse,
        unknown,
        unknown,
        AuthenticatedLocals
    > = async (_req, res) => {
        const getMeResult = await authService.getMe({ userId: res.locals.user.id });

        if (!getMeResult.success) {
            const errorCode = getMeResult.data;

            if (errorCode === Services.Responses.GetMeErrorCode.USER_NOT_FOUND) {
                res.status(401).send({
                    success: false,
                    error: { code: SharedErrorCode.UNAUTHORIZED },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const user = getMeResult.data;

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
