import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export type RegisterDTOUserData = {
    id: string;
    email: string;
    displayName: string;
};

export enum RegisterErrorCode {
    INVALID_EMAIL = 'INVALID_EMAIL',
    INVALID_DISPLAY_NAME = 'INVALID_DISPLAY_NAME',
    INVALID_PASSWORD = 'INVALID_PASSWORD',
    EMAIL_TAKEN = 'EMAIL_TAKEN',
    DISPLAY_NAME_TAKEN = 'DISPLAY_NAME_TAKEN',
}

export type RegisterErrorType = ValidateErrorSubType<{
    code: RegisterErrorCode;
}>;

export type RegisterResponse = ServerResponse<
    RegisterDTOUserData,
    GetServerError<RegisterErrorType>
>;
