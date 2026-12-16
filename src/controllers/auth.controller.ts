import { RequestHandler } from 'express';

import { authService } from '@/services/auth.service';
import { Services } from '@/services/types';
import { assertNever } from '@/utils/assert-never';
import { Controllers } from '@/controllers/types';

class AuthController {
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
}

export const authController = new AuthController();
