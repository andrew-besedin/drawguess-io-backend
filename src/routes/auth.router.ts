import express from 'express';

import { middleware } from '@/middleware';
import {
    loginBodyDTOValidator,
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

authRouter.post(
    '/login',
    middleware.expressValidator(loginBodyDTOValidator),
    authController.login.bind(authController),
);

authRouter.post('/refresh', authController.refresh.bind(authController));

authRouter.get('/me', middleware.authGuard, authController.getMe.bind(authController));
