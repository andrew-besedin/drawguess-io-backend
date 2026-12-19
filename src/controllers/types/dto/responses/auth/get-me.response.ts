import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';

export enum GetMeDTOType {
    USER = 'USER',
    GUEST = 'GUEST',
}

export type GetMeDTOUserData = {
    type: GetMeDTOType.USER;
    id: string;
    email: string;
    displayName: string;
};

export type GetMeDTOGuestData = {
    type: GetMeDTOType.GUEST;
    id: string;
    displayName: string;
};

export type GetMeResponse = ServerResponse<GetMeDTOUserData | GetMeDTOGuestData, GetServerError>;
