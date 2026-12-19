import { z } from 'zod';

import { AppSocket } from '@/websockets/types/socket';
import { WebSockets } from '@/websockets/types';
import { roomsController } from '@/websockets/controllers/rooms.controller';
import { registerSocketHandler } from '@/websockets/internals/register-handler';
import {
    addStrokePointsDTOSchema,
    chooseWordDTOSchema,
    fillDTOSchema,
    joinRoomDTOSchema,
    kickPlayerDTOSchema,
    sendChatMessageDTOSchema,
    startStrokeDTOSchema,
    updateRoomSettingsDTOSchema,
} from '@/websockets/controllers/types/dto/params';

const emptyParamsSchema = z.unknown();

export const roomsRouter = (socket: AppSocket): void => {
    const context = { socket };
    const { ServerEvent } = WebSockets.Controllers;

    registerSocketHandler({
        socket,
        event: ServerEvent.ROOM_JOIN,
        schema: joinRoomDTOSchema,
        handler: (params) => roomsController.join(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.ROOM_LEAVE,
        schema: emptyParamsSchema,
        handler: (params) => roomsController.leave(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.ROOM_UPDATE_SETTINGS,
        schema: updateRoomSettingsDTOSchema,
        handler: (params) => roomsController.updateSettings(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.ROOM_KICK,
        schema: kickPlayerDTOSchema,
        handler: (params) => roomsController.kick(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.GAME_START,
        schema: emptyParamsSchema,
        handler: (params) => roomsController.startGame(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.TURN_CHOOSE_WORD,
        schema: chooseWordDTOSchema,
        handler: (params) => roomsController.chooseWord(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_STROKE_START,
        schema: startStrokeDTOSchema,
        handler: (params) => roomsController.startStroke(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_STROKE_POINTS,
        schema: addStrokePointsDTOSchema,
        handler: (params) => roomsController.addStrokePoints(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_STROKE_END,
        schema: emptyParamsSchema,
        handler: (params) => roomsController.endStroke(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_FILL,
        schema: fillDTOSchema,
        handler: (params) => roomsController.fill(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_UNDO,
        schema: emptyParamsSchema,
        handler: (params) => roomsController.undo(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.DRAW_CLEAR,
        schema: emptyParamsSchema,
        handler: (params) => roomsController.clear(params, context),
    });

    registerSocketHandler({
        socket,
        event: ServerEvent.CHAT_SEND,
        schema: sendChatMessageDTOSchema,
        handler: (params) => roomsController.sendChatMessage(params, context),
    });

    socket.on('disconnect', () => {
        roomsController.handleDisconnect(socket);
    });
};
