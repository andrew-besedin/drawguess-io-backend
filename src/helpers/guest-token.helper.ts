import jwt from 'jsonwebtoken';

import { config } from '@/config';
import {
    GUEST_TOKEN_TYPE,
    GuestTokenPayload,
    guestTokenPayloadSchema,
} from '@/types/guest-token-payload';
import { Helpers } from '@/helpers/types';

class GuestTokenHelper {
    readonly GUEST_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

    issueToken = ({
        guestId,
        displayName,
    }: {
        guestId: string;
        displayName: string;
    }): Helpers.Responses.IssueTokenDTO => {
        const payload: GuestTokenPayload = {
            type: GUEST_TOKEN_TYPE,
            guestId,
            displayName,
        };

        const expiresAt = new Date(Date.now() + this.GUEST_TOKEN_TTL_MS);

        const token = jwt.sign(payload, config.JWT_SECRET, {
            expiresIn: this.GUEST_TOKEN_TTL_MS / 1000,
            algorithm: 'HS256',
        });

        return {
            token,
            expiresAt,
        };
    };

    verifyToken = ({ token }: { token: string }): Helpers.Responses.VerifyGuestTokenDTO => {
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

        const payloadValidationResult = guestTokenPayloadSchema.safeParse(payloadRaw);

        if (!payloadValidationResult.success) {
            return {
                success: false,
                data: Helpers.Responses.VerifyTokenErrorCode.INVALID_PAYLOAD,
            };
        }

        return {
            success: true,
            data: payloadValidationResult.data,
        };
    };
}

export const guestTokenHelper = new GuestTokenHelper();
