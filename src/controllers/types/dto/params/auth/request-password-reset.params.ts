import { stringBodyFieldValidator } from './shared.validators';

export type RequestPasswordResetBodyDTO = {
    email: string;
};

export const requestPasswordResetBodyDTOValidator = [stringBodyFieldValidator('email', 320)];
