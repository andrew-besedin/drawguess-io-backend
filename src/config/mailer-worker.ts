import { z } from 'zod';

import { parseEnv } from './parse-env';
import { sharedEnvSchema } from './shared';

const optionalString = z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value));

const envSchema = sharedEnvSchema.extend({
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

export const mailerWorkerConfig = parseEnv(envSchema);
