import express from 'express';

import { middleware } from '@/middleware';
import { getUserProfileParamsDTOValidator } from '@/controllers/types/dto/params';
import { statsController } from '@/controllers/stats.controller';

export const usersRouter = express.Router();

usersRouter.get(
    '/:name',
    middleware.expressValidator(getUserProfileParamsDTOValidator),
    statsController.getUserProfile.bind(statsController),
);
