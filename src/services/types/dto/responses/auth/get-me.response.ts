import { AuthUserData } from './shared';

export enum GetMeErrorCode {
    USER_NOT_FOUND = 'USER_NOT_FOUND',
}

export type GetMeSuccessDTO = {
    success: true;
    data: AuthUserData;
};

export type GetMeErrorDTO = {
    success: false;
    data: GetMeErrorCode;
};

export type GetMeDTO = GetMeSuccessDTO | GetMeErrorDTO;
