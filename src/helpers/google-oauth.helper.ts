import jwt from 'jsonwebtoken';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';

import { config } from '@/config';
import {
    GOOGLE_SIGNUP_TOKEN_TYPE,
    GoogleSignupTokenPayload,
    googleSignupTokenPayloadSchema,
} from '@/types/google-signup-token-payload';
import { Helpers } from '@/helpers/types';
import { logger } from '@/utils/logger';

class GoogleOAuthHelper {
    readonly OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
    readonly SIGNUP_TOKEN_TTL_MS = 10 * 60 * 1000;

    private client = new OAuth2Client({
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        redirectUri: new URL('/api/v1/auth/google/callback', config.FRONTEND_BASE_URL).toString(),
    });

    createAuthorizationRequest = async ({
        state,
    }: {
        state: string;
    }): Promise<Helpers.Responses.GoogleAuthorizationRequestData> => {
        const { codeVerifier, codeChallenge } = await this.client.generateCodeVerifierAsync();

        const authorizationUrl = this.client.generateAuthUrl({
            access_type: 'online',
            scope: ['openid', 'email', 'profile'],
            prompt: 'select_account',
            state,
            code_challenge_method: CodeChallengeMethod.S256,
            code_challenge: codeChallenge,
        });

        return {
            authorizationUrl,
            codeVerifier,
        };
    };

    exchangeCode = async ({
        code,
        codeVerifier,
    }: {
        code: string;
        codeVerifier: string;
    }): Promise<Helpers.Responses.ExchangeGoogleCodeDTO> => {
        try {
            const { tokens } = await this.client.getToken({ code, codeVerifier });

            if (typeof tokens.id_token !== 'string') {
                return {
                    success: false,
                    data: Helpers.Responses.ExchangeGoogleCodeErrorCode.EXCHANGE_FAILED,
                };
            }

            const ticket = await this.client.verifyIdToken({
                idToken: tokens.id_token,
                audience: config.GOOGLE_CLIENT_ID,
            });

            const payload = ticket.getPayload();

            if (payload === undefined || typeof payload.email !== 'string') {
                return {
                    success: false,
                    data: Helpers.Responses.ExchangeGoogleCodeErrorCode.EXCHANGE_FAILED,
                };
            }

            return {
                success: true,
                data: {
                    googleId: payload.sub,
                    email: payload.email,
                    isEmailVerified: payload.email_verified === true,
                    name: payload.name ?? null,
                },
            };
        } catch (error) {
            logger.warn('exchangeCode -> Google code exchange failed:');
            logger.warn(error);

            return {
                success: false,
                data: Helpers.Responses.ExchangeGoogleCodeErrorCode.EXCHANGE_FAILED,
            };
        }
    };

    issueSignupToken = ({ googleId, email }: { googleId: string; email: string }): string => {
        const payload: GoogleSignupTokenPayload = {
            type: GOOGLE_SIGNUP_TOKEN_TYPE,
            googleId,
            email,
        };

        return jwt.sign(payload, config.JWT_SECRET, {
            expiresIn: this.SIGNUP_TOKEN_TTL_MS / 1000,
            algorithm: 'HS256',
        });
    };

    verifySignupToken = ({ token }: { token: string }): GoogleSignupTokenPayload | null => {
        let payloadRaw: unknown;

        try {
            payloadRaw = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
                return null;
            }

            throw error;
        }

        const payloadValidationResult = googleSignupTokenPayloadSchema.safeParse(payloadRaw);

        return payloadValidationResult.success ? payloadValidationResult.data : null;
    };
}

export const googleOAuthHelper = new GoogleOAuthHelper();
