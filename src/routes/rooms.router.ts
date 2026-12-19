import express from 'express';

import { middleware } from '@/middleware';
import {
    createRoomBodyDTOValidator,
    roomCodeParamsDTOValidator,
} from '@/controllers/types/dto/params';
import { roomsController } from '@/controllers/rooms.controller';

export const roomsRouter = express.Router();

roomsRouter.post(
    '/',
    middleware.identityGuard,
    middleware.expressValidator(createRoomBodyDTOValidator),
    roomsController.createRoom.bind(roomsController),
);

roomsRouter.get(
    '/:code',
    middleware.expressValidator(roomCodeParamsDTOValidator),
    roomsController.getRoomInfo.bind(roomsController),
);
