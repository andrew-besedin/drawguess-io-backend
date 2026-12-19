export type GoogleAuthorizationRequestData = {
    authorizationUrl: string;
    codeVerifier: string;
};

export enum ExchangeGoogleCodeErrorCode {
    EXCHANGE_FAILED = 'EXCHANGE_FAILED',
}

export type ExchangeGoogleCodeDTOData = {
    googleId: string;
    email: string;
    isEmailVerified: boolean;
    name: string | null;
};

export type ExchangeGoogleCodeSuccessDTO = {
    success: true;
    data: ExchangeGoogleCodeDTOData;
};

export type ExchangeGoogleCodeErrorDTO = {
    success: false;
    data: ExchangeGoogleCodeErrorCode;
};

export type ExchangeGoogleCodeDTO = ExchangeGoogleCodeSuccessDTO | ExchangeGoogleCodeErrorDTO;
