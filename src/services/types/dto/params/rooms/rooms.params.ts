import { DrawPoint, DrawTool } from '@/entities/draw-operation.value';

export type RoomSettingsInputDTO = {
    maxPlayers?: unknown;
    rounds?: unknown;
    drawTimeSeconds?: unknown;
    hintsEnabled?: unknown;
    categoryId?: unknown;
};

export type CreateRoomDTO = RoomSettingsInputDTO;

export type RoomCodeDTO = {
    code: string;
};

export type KickPlayerDTO = RoomCodeDTO & {
    targetPlayerId: string;
};

export type UpdateRoomSettingsDTO = RoomCodeDTO & {
    settings: RoomSettingsInputDTO;
};

export type ChooseWordDTO = RoomCodeDTO & {
    word: string;
};

export type StartStrokeDTO = RoomCodeDTO & {
    tool: DrawTool;
    color: string;
    size: number;
    points: DrawPoint[];
};

export type AddStrokePointsDTO = RoomCodeDTO & {
    points: DrawPoint[];
};

export type FillDTO = RoomCodeDTO & {
    point: DrawPoint;
    color: string;
};

export type SendChatMessageDTO = RoomCodeDTO & {
    text: string;
};
