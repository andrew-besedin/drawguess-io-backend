import type { AuthTokenPayload } from '@/types/auth-token-payload';

export enum VerifyTokenErrorCode {
    INVALID_SIGNATURE = 'INVALID_SIGNATURE',
    INVALID_PAYLOAD = 'INVALID_PAYLOAD',
}

export type VerifyTokenSuccessDTO = {
    success: true;
    data: AuthTokenPayload;
};

export type VerifyTokenErrorDTO = {
    success: false;
    data: VerifyTokenErrorCode;
};

export type VerifyTokenDTO = VerifyTokenSuccessDTO | VerifyTokenErrorDTO;
