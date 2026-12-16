import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export type LoginDTOUserData = {
    id: string;
    email: string;
    displayName: string;
};

export enum LoginErrorCode {
    INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
    EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED',
}

export type LoginErrorType = ValidateErrorSubType<{
    code: LoginErrorCode;
}>;

export type LoginResponse = ServerResponse<LoginDTOUserData, GetServerError<LoginErrorType>>;
