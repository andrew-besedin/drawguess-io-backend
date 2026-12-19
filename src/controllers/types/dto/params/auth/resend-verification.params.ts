import { stringBodyFieldValidator } from './shared.validators';

export type ResendVerificationBodyDTO = {
    email: string;
};

export const resendVerificationBodyDTOValidator = [stringBodyFieldValidator('email', 320)];
