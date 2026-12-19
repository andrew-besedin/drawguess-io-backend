import type { GuestTokenPayload } from '@/types/guest-token-payload';
import { VerifyTokenErrorCode } from '../auth-token/verify-token.response';

export type VerifyGuestTokenSuccessDTO = {
    success: true;
    data: GuestTokenPayload;
};

export type VerifyGuestTokenErrorDTO = {
    success: false;
    data: VerifyTokenErrorCode;
};

export type VerifyGuestTokenDTO = VerifyGuestTokenSuccessDTO | VerifyGuestTokenErrorDTO;
