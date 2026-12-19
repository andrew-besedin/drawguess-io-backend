import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export enum CreateRoomErrorCode {
    INVALID_PARAMS = 'INVALID_PARAMS',
    CATEGORY_NOT_FOUND = 'CATEGORY_NOT_FOUND',
}

export type CreateRoomDTOData = {
    code: string;
};

export type CreateRoomResponse = ServerResponse<
    CreateRoomDTOData,
    GetServerError<ValidateErrorSubType<{ code: CreateRoomErrorCode }>>
>;

export enum GetRoomInfoErrorCode {
    ROOM_NOT_FOUND = 'ROOM_NOT_FOUND',
}

export type GetRoomInfoDTOData = {
    code: string;
    playersCount: number;
    maxPlayers: number;
    state: 'WAITING' | 'CHOOSING_WORD' | 'DRAWING' | 'TURN_RESULTS' | 'GAME_RESULTS';
};

export type GetRoomInfoResponse = ServerResponse<
    GetRoomInfoDTOData,
    GetServerError<ValidateErrorSubType<{ code: GetRoomInfoErrorCode }>>
>;
