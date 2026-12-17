import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';

export type RefreshDTOUserData = {
    id: string;
    email: string;
    displayName: string;
};

export type RefreshResponse = ServerResponse<RefreshDTOUserData, GetServerError>;
