import { z } from 'zod';

import { parseEnv } from './parse-env';

export const sharedEnvSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('production'),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).optional(),

    RABBITMQ_HOST: z.string().min(1),
    RABBITMQ_PORT: z.coerce.number().min(1).max(65535).default(5672),
    RABBITMQ_USER: z.string().min(1),
    RABBITMQ_PASSWORD: z.string().min(1),
});

export const sharedConfig = parseEnv(sharedEnvSchema);
