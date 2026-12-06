import { AuthUserWithSessionData } from './shared';

export enum RefreshErrorCode {
    INVALID_REFRESH_TOKEN = 'INVALID_REFRESH_TOKEN',
}

export type RefreshSuccessDTO = {
    success: true;
    data: AuthUserWithSessionData;
};

export type RefreshErrorDTO = {
    success: false;
    data: RefreshErrorCode;
};

export type RefreshDTO = RefreshSuccessDTO | RefreshErrorDTO;
