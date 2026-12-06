import jwt from 'jsonwebtoken';

import { config } from '@/config';
import { AuthTokenPayload, authTokenPayloadSchema } from '@/types/auth-token-payload';
import { Helpers } from '@/helpers/types';

class AuthTokenHelper {
    private ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;

    issueToken = ({
        id,
        displayName,
    }: {
        id: string;
        displayName: string;
    }): Helpers.Responses.IssueTokenDTO => {
        const authSignaturePayload: AuthTokenPayload = {
            id,
            displayName,
        };

        const expiresAt = new Date(Date.now() + this.ACCESS_TOKEN_TTL_MS);

        const token = jwt.sign(authSignaturePayload, config.JWT_SECRET, {
            expiresIn: this.ACCESS_TOKEN_TTL_MS / 1000,
            algorithm: 'HS256',
        });

        return {
            token,
            expiresAt,
        };
    };

    verifyToken = ({ token }: { token: string }): Helpers.Responses.VerifyTokenDTO => {
        let payloadRaw: unknown;

        try {
            payloadRaw = jwt.verify(token, config.JWT_SECRET, {
                algorithms: ['HS256'],
            });
        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
                return {
                    success: false,
                    data: Helpers.Responses.VerifyTokenErrorCode.INVALID_SIGNATURE,
                };
            }

            throw error;
        }

        const payloadValidationResult = authTokenPayloadSchema.safeParse(payloadRaw);
        if (!payloadValidationResult.success) {
            return {
                success: false,
                data: Helpers.Responses.VerifyTokenErrorCode.INVALID_PAYLOAD,
            };
        }

        const payload = payloadValidationResult.data;

        return {
            success: true,
            data: payload,
        };
    };
}

export const authTokenHelper = new AuthTokenHelper();
