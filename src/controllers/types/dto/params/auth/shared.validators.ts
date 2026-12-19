import { body } from 'express-validator';

export const stringBodyFieldValidator = (field: string, maxLength: number) =>
    body(field)
        .not()
        .isArray()
        .withMessage(`${field} must be a single value`)
        .isString()
        .withMessage(`${field} must be a string`)
        .bail()
        .isLength({ max: maxLength })
        .withMessage(`${field} must be at most ${maxLength} characters long`);
