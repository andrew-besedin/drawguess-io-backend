import { stringBodyFieldValidator } from './shared.validators';

export type LoginAsGuestBodyDTO = {
    displayName: string;
};

export const loginAsGuestBodyDTOValidator = [stringBodyFieldValidator('displayName', 64)];
