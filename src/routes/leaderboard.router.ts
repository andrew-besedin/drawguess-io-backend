import express from 'express';

import { middleware } from '@/middleware';
import { getLeaderboardQueryDTOValidator } from '@/controllers/types/dto/params';
import { statsController } from '@/controllers/stats.controller';

export const leaderboardRouter = express.Router();

leaderboardRouter.get(
    '/',
    middleware.expressValidator(getLeaderboardQueryDTOValidator),
    statsController.getLeaderboard.bind(statsController),
);
