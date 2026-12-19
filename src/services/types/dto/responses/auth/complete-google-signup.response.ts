import { AuthUserWithSessionData } from './shared';

export enum CompleteGoogleSignupErrorCode {
    INVALID_SIGNUP_TOKEN = 'INVALID_SIGNUP_TOKEN',
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
    DISPLAY_NAME_TAKEN = 'DISPLAY_NAME_TAKEN',
    EMAIL_TAKEN = 'EMAIL_TAKEN',
}

export type CompleteGoogleSignupSuccessDTO = {
    success: true;
    data: AuthUserWithSessionData;
};

export type CompleteGoogleSignupErrorDTO = {
    success: false;
    data: CompleteGoogleSignupErrorCode;
};

export type CompleteGoogleSignupDTO = CompleteGoogleSignupSuccessDTO | CompleteGoogleSignupErrorDTO;
