import { z } from 'zod';

import { DrawTool, MAX_POINTS_PER_DRAW_EVENT } from '@/entities/draw-operation.value';

const drawPointSchema = z.tuple([z.number(), z.number()]);

const drawPointsSchema = z.array(drawPointSchema).max(MAX_POINTS_PER_DRAW_EVENT);

export const joinRoomDTOSchema = z.object({
    code: z.string().max(16),
});

export type JoinRoomDTO = z.infer<typeof joinRoomDTOSchema>;

export const updateRoomSettingsDTOSchema = z.object({
    settings: z.object({
        maxPlayers: z.number().optional(),
        rounds: z.number().optional(),
        drawTimeSeconds: z.number().optional(),
        hintsEnabled: z.boolean().optional(),
        categoryId: z.number().optional(),
    }),
});

export type UpdateRoomSettingsDTO = z.infer<typeof updateRoomSettingsDTOSchema>;

export const kickPlayerDTOSchema = z.object({
    playerId: z.string().max(64),
});

export type KickPlayerDTO = z.infer<typeof kickPlayerDTOSchema>;

export const chooseWordDTOSchema = z.object({
    word: z.string().max(64),
});

export type ChooseWordDTO = z.infer<typeof chooseWordDTOSchema>;

export const startStrokeDTOSchema = z.object({
    tool: z.enum(DrawTool),
    color: z.string().max(16),
    size: z.number(),
    points: drawPointsSchema,
});

export type StartStrokeDTO = z.infer<typeof startStrokeDTOSchema>;

export const addStrokePointsDTOSchema = z.object({
    points: drawPointsSchema,
});

export type AddStrokePointsDTO = z.infer<typeof addStrokePointsDTOSchema>;

export const fillDTOSchema = z.object({
    point: drawPointSchema,
    color: z.string().max(16),
});

export type FillDTO = z.infer<typeof fillDTOSchema>;

export const sendChatMessageDTOSchema = z.object({
    text: z.string().max(200),
});

export type SendChatMessageDTO = z.infer<typeof sendChatMessageDTOSchema>;
