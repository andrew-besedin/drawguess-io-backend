export enum VerifyEmailErrorCode {
    INVALID_TOKEN = 'INVALID_TOKEN',
}

export type VerifyEmailSuccessDTO = {
    success: true;
    data: null;
};

export type VerifyEmailErrorDTO = {
    success: false;
    data: VerifyEmailErrorCode;
};

export type VerifyEmailDTO = VerifyEmailSuccessDTO | VerifyEmailErrorDTO;
