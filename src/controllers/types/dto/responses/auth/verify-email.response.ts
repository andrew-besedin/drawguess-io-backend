import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export enum VerifyEmailErrorCode {
    INVALID_TOKEN = 'INVALID_TOKEN',
}

export type VerifyEmailErrorType = ValidateErrorSubType<{
    code: VerifyEmailErrorCode;
}>;

export type VerifyEmailResponse = ServerResponse<null, GetServerError<VerifyEmailErrorType>>;
