import express, { NextFunction, RequestHandler, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ValidationChain, validationResult } from 'express-validator';

import {
    SharedErrorResponse,
    SharedErrorCode,
} from '@/controllers/types/dto/responses/shared/shared.response';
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
