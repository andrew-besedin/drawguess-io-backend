import { body } from 'express-validator';

export type RegisterBodyDTO = {
    email: string;
    displayName: string;
    password: string;
};

export const registerBodyDTOValidator = [
    body('email')
        .not()
        .isArray()
        .withMessage('email must be a single value')
        .isString()
        .withMessage('email must be a string')
        .bail()
        .isLength({ max: 320 })
        .withMessage('email must be at most 320 characters long'),
    body('displayName')
        .not()
        .isArray()
        .withMessage('displayName must be a single value')
        .isString()
        .withMessage('displayName must be a string')
        .bail()
        .isLength({ max: 64 })
        .withMessage('displayName must be at most 64 characters long'),
    body('password')
        .not()
        .isArray()
        .withMessage('password must be a single value')
        .isString()
        .withMessage('password must be a string')
        .bail()
        .isLength({ max: 256 })
        .withMessage('password must be at most 256 characters long'),
];
