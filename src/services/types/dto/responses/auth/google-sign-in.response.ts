import { AuthUserWithSessionData } from './shared';

export enum GoogleSignInErrorCode {
    GOOGLE_AUTH_FAILED = 'GOOGLE_AUTH_FAILED',
    GOOGLE_EMAIL_NOT_VERIFIED = 'GOOGLE_EMAIL_NOT_VERIFIED',
}

export enum GoogleSignInResultType {
    SIGNED_IN = 'SIGNED_IN',
    DISPLAY_NAME_REQUIRED = 'DISPLAY_NAME_REQUIRED',
}

export type GoogleSignInSignedInData = {
    type: GoogleSignInResultType.SIGNED_IN;
} & AuthUserWithSessionData;

export type GoogleSignInDisplayNameRequiredData = {
    type: GoogleSignInResultType.DISPLAY_NAME_REQUIRED;
    signupToken: string;
    signupTokenExpiresAt: Date;
    suggestedDisplayName: string;
};

export type GoogleSignInSuccessDTO = {
    success: true;
    data: GoogleSignInSignedInData | GoogleSignInDisplayNameRequiredData;
};

export type GoogleSignInErrorDTO = {
    success: false;
    data: GoogleSignInErrorCode;
};

export type GoogleSignInDTO = GoogleSignInSuccessDTO | GoogleSignInErrorDTO;
