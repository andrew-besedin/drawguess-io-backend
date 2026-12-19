import { body, param } from 'express-validator';

export type CreateRoomBodyDTO = {
    maxPlayers?: number;
    rounds?: number;
    drawTimeSeconds?: number;
    hintsEnabled?: boolean;
    categoryId?: number;
};

const optionalNumberBodyValidator = (field: string) =>
    body(field)
        .optional()
        .custom((value: unknown) => typeof value === 'number')
        .withMessage(`${field} must be a number`);

export const createRoomBodyDTOValidator = [
    optionalNumberBodyValidator('maxPlayers'),
    optionalNumberBodyValidator('rounds'),
    optionalNumberBodyValidator('drawTimeSeconds'),
    optionalNumberBodyValidator('categoryId'),
    body('hintsEnabled')
        .optional()
        .custom((value: unknown) => typeof value === 'boolean')
        .withMessage('hintsEnabled must be a boolean'),
];

export type RoomCodeParamsDTO = {
    code: string;
};

export const roomCodeParamsDTOValidator = [
    param('code')
        .isString()
        .withMessage('code must be a string')
        .bail()
        .isLength({ min: 1, max: 16 })
        .withMessage('code must be from 1 to 16 characters long'),
];
