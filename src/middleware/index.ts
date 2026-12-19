import express, { NextFunction, RequestHandler, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ValidationChain, validationResult } from 'express-validator';

import {
    SharedErrorResponse,
    SharedErrorCode,
} from '@/controllers/types/dto/responses/shared/shared.response';
import { ACCESS_TOKEN_COOKIE_NAME } from '@/constants';
import { authTokenHelper } from '@/helpers/auth-token.helper';
import { Helpers } from '@/helpers/types';
import { AuthenticatedLocals, PlayerLocals } from '@/types/authenticated-locals';
import { identityHelper } from '@/helpers/identity.helper';
import { assertNever } from '@/utils/assert-never';
import { logger } from '@/utils/logger';

class Middleware {
    private tooManyRequestsMessage = {
        success: false,
        error: {
            code: SharedErrorCode.TOO_MANY_REQUESTS,
        },
    };

    defaultRateLimitMiddleware = rateLimit({
        windowMs: 10 * 60 * 1000,
        limit: 6000,
        message: this.tooManyRequestsMessage,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
    });

    emailSendingRateLimitMiddleware = rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        message: this.tooManyRequestsMessage,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
    });

    securityHeadersMiddleware = helmet({
        hsts: true,
    });

    securityPermissionsPolicyMiddleware: RequestHandler = (_req, res, next) => {
        res.setHeader('Permissions-Policy', 'fullscreen=()');
        next();
    };

    private jsonParserMiddleware = express.json({
        limit: '100kb',
    });
    private cookieParserMiddleware = cookieParser();

    requestMiddleware = [
        this.defaultRateLimitMiddleware,
        this.securityHeadersMiddleware,
        this.securityPermissionsPolicyMiddleware,
        this.jsonParserMiddleware,
        this.cookieParserMiddleware,
    ];

    identityGuard: RequestHandler<unknown, SharedErrorResponse, unknown, unknown, PlayerLocals> = (
        req,
        res,
        next,
    ): void => {
        const player = identityHelper.resolvePlayer(req.cookies);

        if (player === null) {
            this.sendUnauthorized(res);
            return;
        }

        res.locals.player = player;

        next();
    };

    private sendUnauthorized = (res: Response<SharedErrorResponse>): void => {
        res.status(401).send({
            success: false,
            error: {
                code: SharedErrorCode.UNAUTHORIZED,
            },
        });
    };

    authGuard: RequestHandler<unknown, SharedErrorResponse, unknown, unknown, AuthenticatedLocals> =
        (req, res, next): void => {
            const accessToken: unknown = req.cookies[ACCESS_TOKEN_COOKIE_NAME];

            if (typeof accessToken !== 'string' || accessToken.length === 0) {
                this.sendUnauthorized(res);
                return;
            }

            const verifyTokenResult = authTokenHelper.verifyToken({ token: accessToken });

            if (!verifyTokenResult.success) {
                const errorCode = verifyTokenResult.data;

                if (
                    errorCode === Helpers.Responses.VerifyTokenErrorCode.INVALID_SIGNATURE ||
                    errorCode === Helpers.Responses.VerifyTokenErrorCode.INVALID_PAYLOAD
                ) {
                    this.sendUnauthorized(res);
                    return;
                }

                assertNever(errorCode);
                return;
            }

            const tokenPayload = verifyTokenResult.data;

            res.locals.user = {
                id: tokenPayload.id,
                displayName: tokenPayload.displayName,
            };

            next();
        };

    expressValidator = (validators: ValidationChain[]) => {
        return [
            ...validators,
            (req: Request, res: Response, next: NextFunction) => {
                const errors = validationResult(req);

                if (!errors.isEmpty()) {
                    res.status(400).send({
                        success: false,
                        error: {
                            code: SharedErrorCode.VALIDATION_ERROR,
                            details: errors.array().map((error) => ({
                                type: error.type,
                                msg: error.msg,
                                location: 'location' in error ? error.location : undefined,
                            })),
                        },
                    });
                    return;
                }

                next();
            },
        ];
    };

    private expressPayloadSizeErrorHandler = (
        err: Error,
        _req: Request,
        res: Response<SharedErrorResponse>,
        next: NextFunction,
    ) => {
        const isPayloadSizeError =
            'type' in err &&
            err.type === 'entity.too.large' &&
            'status' in err &&
            err.status === 413;

        if (isPayloadSizeError) {
            res.status(413).send({
                success: false,
                error: {
                    code: SharedErrorCode.PAYLOAD_TOO_LARGE,
                },
            });
        } else {
            next(err);
        }
    };

    private expressJSONErrorHandler = (
        err: Error,
        _req: Request,
        res: Response<SharedErrorResponse>,
        next: NextFunction,
    ) => {
        const isExpressJSONError =
            err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err;

        if (isExpressJSONError) {
            res.status(400).send({
                success: false,
                error: {
                    code: SharedErrorCode.INVALID_BODY_JSON_ERROR,
                },
            });
        } else {
            next(err);
        }
    };

    private globalErrorHandler = (
        err: Error,
        _req: Request,
        res: Response<SharedErrorResponse>,
        _next: NextFunction,
    ) => {
        logger.error('Global error handler:');
        logger.error(err);
        res.status(500).send({
            success: false,
            error: {
                code: SharedErrorCode.INTERNAL_ERROR,
            },
        });
    };

    resultGlobalErrorHandler = [
        this.expressPayloadSizeErrorHandler,
        this.expressJSONErrorHandler,
        this.globalErrorHandler,
    ];
}

export const middleware = new Middleware();
