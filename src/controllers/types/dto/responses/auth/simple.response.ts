import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export type LogoutResponse = ServerResponse<null, GetServerError>;

export type ResendVerificationResponse = ServerResponse<null, GetServerError>;

export type RequestPasswordResetResponse = ServerResponse<null, GetServerError>;

export enum ConfirmPasswordResetErrorCode {
    INVALID_TOKEN = 'INVALID_TOKEN',
    INVALID_PASSWORD = 'INVALID_PASSWORD',
}

export type ConfirmPasswordResetResponse = ServerResponse<
    null,
    GetServerError<ValidateErrorSubType<{ code: ConfirmPasswordResetErrorCode }>>
>;

export enum LoginAsGuestErrorCode {
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
}

export type LoginAsGuestDTOGuestData = {
    type: 'GUEST';
    id: string;
    displayName: string;
};

export type LoginAsGuestResponse = ServerResponse<
    LoginAsGuestDTOGuestData,
    GetServerError<ValidateErrorSubType<{ code: LoginAsGuestErrorCode }>>
>;

export enum CompleteGoogleSignupErrorCode {
    INVALID_SIGNUP_TOKEN = 'INVALID_SIGNUP_TOKEN',
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
    DISPLAY_NAME_TAKEN = 'DISPLAY_NAME_TAKEN',
    EMAIL_TAKEN = 'EMAIL_TAKEN',
}

export type CompleteGoogleSignupDTOUserData = {
    id: string;
    email: string;
    displayName: string;
};

export type CompleteGoogleSignupResponse = ServerResponse<
    CompleteGoogleSignupDTOUserData,
    GetServerError<ValidateErrorSubType<{ code: CompleteGoogleSignupErrorCode }>>
>;
