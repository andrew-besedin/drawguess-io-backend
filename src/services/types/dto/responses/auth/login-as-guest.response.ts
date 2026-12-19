export enum LoginAsGuestErrorCode {
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
}

export type LoginAsGuestDTOData = {
    guest: {
        id: string;
        displayName: string;
    };
    guestToken: string;
    guestTokenExpiresAt: Date;
};

export type LoginAsGuestSuccessDTO = {
    success: true;
    data: LoginAsGuestDTOData;
};

export type LoginAsGuestErrorDTO = {
    success: false;
    data: LoginAsGuestErrorCode;
};

export type LoginAsGuestDTO = LoginAsGuestSuccessDTO | LoginAsGuestErrorDTO;
