import { body } from 'express-validator';

export type VerifyEmailBodyDTO = {
    token: string;
};

export const verifyEmailBodyDTOValidator = [
    body('token')
        .not()
        .isArray()
        .withMessage('token must be a single value')
        .isString()
        .withMessage('token must be a string')
        .bail()
        .isLength({ max: 256 })
        .withMessage('token must be at most 256 characters long'),
];
