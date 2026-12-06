import 'dotenv/config';
import { z } from 'zod';

const optionalString = z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value));

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('production'),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).optional(),

    PGUSER: z.string().min(1),
    PGPASSWORD: z.string().min(1),
    PGHOST: z.string().min(1),
    PGPORT: z.coerce.number().min(1).max(65535),
    PGDATABASE: z.string().min(1),

    PORT: z.coerce.number().default(3000),

    JWT_SECRET: z.string().min(32),

    TRUST_PROXY_DEPTH: z.coerce.number().int().nonnegative(),

    FRONTEND_BASE_URL: z.url(),

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().min(1).max(65535).default(587),
    SMTP_SECURE: z
        .enum(['true', 'false'])
        .default('false')
        .transform((value) => value === 'true'),
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    EMAIL_FROM: z.string().min(1).default('DrawGuess <no-reply@localhost>'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('Invalid environment variables:');
    console.error(z.treeifyError(parsed.error));
    throw new Error('Invalid environment variables.');
}

export const config = {
    ...parsed.data,
};
