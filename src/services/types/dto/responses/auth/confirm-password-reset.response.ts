export enum ConfirmPasswordResetErrorCode {
    INVALID_TOKEN = 'INVALID_TOKEN',
    INVALID_PASSWORD = 'INVALID_PASSWORD',
}

export type ConfirmPasswordResetSuccessDTO = {
    success: true;
    data: null;
};

export type ConfirmPasswordResetErrorDTO = {
    success: false;
    data: ConfirmPasswordResetErrorCode;
};

export type ConfirmPasswordResetDTO = ConfirmPasswordResetSuccessDTO | ConfirmPasswordResetErrorDTO;
