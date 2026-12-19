import { AnswerVerdict } from '@/entities/answer-checker.domain-service';
import { RoomErrorCode } from '@/entities/room-errors';
import { RoomState } from '@/entities/room.entity';

export enum RoomsServiceErrorCode {
    ROOM_NOT_FOUND = 'ROOM_NOT_FOUND',
    CATEGORY_NOT_FOUND = 'CATEGORY_NOT_FOUND',
    INVALID_PARAMS = 'INVALID_PARAMS',
    TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
}

export type RoomActionErrorCode = RoomErrorCode | RoomsServiceErrorCode;

export type RoomActionDTO<T = null> =
    | { success: true; data: T }
    | { success: false; data: RoomActionErrorCode };

export type CreateRoomDTOData = {
    code: string;
};

export type CreateRoomDTO = RoomActionDTO<CreateRoomDTOData>;

export type GetRoomInfoDTOData = {
    code: string;
    playersCount: number;
    maxPlayers: number;
    state: RoomState;
};

export type GetRoomInfoDTO = RoomActionDTO<GetRoomInfoDTOData>;

export type SendChatMessageDTOData = {
    verdict: AnswerVerdict | null;
};

export type SendChatMessageDTO = RoomActionDTO<SendChatMessageDTOData>;
