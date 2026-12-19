import { AuthUserData } from './shared';

export enum GetCurrentIdentityErrorCode {
    UNAUTHENTICATED = 'UNAUTHENTICATED',
}

export enum CurrentIdentityType {
    USER = 'USER',
    GUEST = 'GUEST',
}

export type CurrentIdentityUserData = {
    type: CurrentIdentityType.USER;
    user: AuthUserData;
};

export type CurrentIdentityGuestData = {
    type: CurrentIdentityType.GUEST;
    guest: {
        id: string;
        displayName: string;
    };
};

export type GetCurrentIdentitySuccessDTO = {
    success: true;
    data: CurrentIdentityUserData | CurrentIdentityGuestData;
};

export type GetCurrentIdentityErrorDTO = {
    success: false;
    data: GetCurrentIdentityErrorCode;
};

export type GetCurrentIdentityDTO = GetCurrentIdentitySuccessDTO | GetCurrentIdentityErrorDTO;
