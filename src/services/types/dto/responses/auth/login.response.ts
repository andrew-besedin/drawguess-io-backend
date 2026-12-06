import { AuthUserWithSessionData } from './shared';

export enum LoginErrorCode {
    TOO_MANY_ATTEMPTS = 'TOO_MANY_ATTEMPTS',
    INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
    EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED',
}

export type LoginSuccessDTO = {
    success: true;
    data: AuthUserWithSessionData;
};

export type LoginErrorDTO = {
    success: false;
    data: LoginErrorCode;
};

export type LoginDTO = LoginSuccessDTO | LoginErrorDTO;
