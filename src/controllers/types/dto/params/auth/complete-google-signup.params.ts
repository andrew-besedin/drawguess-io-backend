import { stringBodyFieldValidator } from './shared.validators';

export type CompleteGoogleSignupBodyDTO = {
    displayName: string;
};

export const completeGoogleSignupBodyDTOValidator = [stringBodyFieldValidator('displayName', 64)];
