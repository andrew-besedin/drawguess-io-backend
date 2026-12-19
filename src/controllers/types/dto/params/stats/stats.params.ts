import { param, query } from 'express-validator';

export type GetLeaderboardQueryDTO = {
    sortBy?: string;
    limit?: string;
    offset?: string;
};

const optionalQueryStringValidator = (field: string) =>
    query(field)
        .optional()
        .not()
        .isArray()
        .withMessage(`${field} must be a single value`)
        .isString()
        .withMessage(`${field} must be a string`)
        .bail()
        .isLength({ max: 16 })
        .withMessage(`${field} must be at most 16 characters long`);

export const getLeaderboardQueryDTOValidator = [
    optionalQueryStringValidator('sortBy'),
    optionalQueryStringValidator('limit'),
    optionalQueryStringValidator('offset'),
];

export type GetUserProfileParamsDTO = {
    name: string;
};

export const getUserProfileParamsDTOValidator = [
    param('name')
        .isString()
        .withMessage('name must be a string')
        .bail()
        .isLength({ min: 1, max: 64 })
        .withMessage('name must be from 1 to 64 characters long'),
];
