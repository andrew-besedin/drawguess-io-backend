import express from 'express';

import { middleware } from '@/middleware';
import {
    registerBodyDTOValidator,
    verifyEmailBodyDTOValidator,
} from '@/controllers/types/dto/params';
import { authController } from '@/controllers/auth.controller';

export const authRouter = express.Router();

authRouter.post(
    '/register',
    middleware.expressValidator(registerBodyDTOValidator),
    authController.register.bind(authController),
);

authRouter.post(
    '/verify-email',
    middleware.expressValidator(verifyEmailBodyDTOValidator),
    authController.verifyEmail.bind(authController),
);
