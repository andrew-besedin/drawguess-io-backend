import express from 'express';

import { middleware } from '@/middleware';
import {
    completeGoogleSignupBodyDTOValidator,
    confirmPasswordResetBodyDTOValidator,
    loginAsGuestBodyDTOValidator,
    loginBodyDTOValidator,
    registerBodyDTOValidator,
    requestPasswordResetBodyDTOValidator,
    resendVerificationBodyDTOValidator,
    verifyEmailBodyDTOValidator,
} from '@/controllers/types/dto/params';
import { authController } from '@/controllers/auth.controller';

export const authRouter = express.Router();

authRouter.post(
    '/guest',
    middleware.expressValidator(loginAsGuestBodyDTOValidator),
    authController.loginAsGuest.bind(authController),
);

authRouter.post(
    '/register',
    middleware.emailSendingRateLimitMiddleware,
    middleware.expressValidator(registerBodyDTOValidator),
    authController.register.bind(authController),
);

authRouter.post(
    '/verify-email',
    middleware.expressValidator(verifyEmailBodyDTOValidator),
    authController.verifyEmail.bind(authController),
);

authRouter.post(
    '/resend-verification',
    middleware.emailSendingRateLimitMiddleware,
    middleware.expressValidator(resendVerificationBodyDTOValidator),
    authController.resendVerification.bind(authController),
);

authRouter.post(
    '/login',
    middleware.expressValidator(loginBodyDTOValidator),
    authController.login.bind(authController),
);

authRouter.post('/refresh', authController.refresh.bind(authController));

authRouter.post('/logout', authController.logout.bind(authController));

authRouter.post(
    '/password-reset/request',
    middleware.emailSendingRateLimitMiddleware,
    middleware.expressValidator(requestPasswordResetBodyDTOValidator),
    authController.requestPasswordReset.bind(authController),
);

authRouter.post(
    '/password-reset/confirm',
    middleware.expressValidator(confirmPasswordResetBodyDTOValidator),
    authController.confirmPasswordReset.bind(authController),
);

authRouter.get('/google', authController.googleStart.bind(authController));

authRouter.get('/google/callback', authController.googleCallback.bind(authController));

authRouter.post(
    '/google/complete',
    middleware.expressValidator(completeGoogleSignupBodyDTOValidator),
    authController.completeGoogleSignup.bind(authController),
);

authRouter.get('/me', authController.getMe.bind(authController));
