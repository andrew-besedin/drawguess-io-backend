module.exports = {
    extends: ['jejolare/backend'],

    ignorePatterns: ['.eslintrc.cjs', 'prettier.config.mjs'],

    rules: {
        'no-param-reassign': [
            'error',
            {
                props: true,
                ignorePropertyModificationsFor: [
                    'acc',
                    'accumulator',
                    'e',
                    'ctx',
                    'context',
                    'req',
                    'request',
                    'res',
                    'response',
                    '$scope',
                    'staticContext',
                    'socket',
                ],
            },
        ],
    },

    overrides: [
        {
            files: ['*.cjs'],
            rules: {
                '@typescript-eslint/no-require-imports': 'off',
                '@typescript-eslint/no-var-requires': 'off',
            },
        },
        {
            files: ['src/entities/**/*.ts'],
            rules: {
                'no-restricted-imports': [
                    'error',
                    {
                        paths: ['express', 'socket.io', 'sequelize', 'pg'],
                        patterns: [
                            '@/controllers/*',
                            '@/routes/*',
                            '@/middleware/*',
                            '@/websockets/*',
                            '@/database/*',
                            '@/helpers/*',
                            '@/services/*',
                        ],
                    },
                ],
            },
        },
    ],

    settings: {
        'import/resolver': {
            typescript: {
                project: './tsconfig.json',
            },
        },
    },
};
