import { body } from 'express-validator';

export type LoginBodyDTO = {
    email: string;
    password: string;
};

export const loginBodyDTOValidator = [
    body('email')
        .not()
        .isArray()
        .withMessage('email must be a single value')
        .isString()
        .withMessage('email must be a string')
        .bail()
        .isLength({ max: 320 })
        .withMessage('email must be at most 320 characters long'),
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
