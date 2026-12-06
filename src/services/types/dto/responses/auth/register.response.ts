import { AuthUserData } from './shared';

export enum RegisterErrorCode {
    INVALID_EMAIL = 'INVALID_EMAIL',
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
    INVALID_PASSWORD = 'INVALID_PASSWORD',
    EMAIL_TAKEN = 'EMAIL_TAKEN',
    DISPLAY_NAME_TAKEN = 'DISPLAY_NAME_TAKEN',
}

export type RegisterSuccessDTO = {
    success: true;
    data: AuthUserData;
};

export type RegisterErrorDTO = {
    success: false;
    data: RegisterErrorCode;
};

export type RegisterDTO = RegisterSuccessDTO | RegisterErrorDTO;
