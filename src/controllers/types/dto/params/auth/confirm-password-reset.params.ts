import { stringBodyFieldValidator } from './shared.validators';

export type ConfirmPasswordResetBodyDTO = {
    token: string;
    password: string;
};

export const confirmPasswordResetBodyDTOValidator = [
    stringBodyFieldValidator('token', 256),
    stringBodyFieldValidator('password', 256),
];
