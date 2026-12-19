import { z } from 'zod';

import { parseEnv } from './parse-env';
import { sharedEnvSchema } from './shared';

const envSchema = sharedEnvSchema.extend({
    PGUSER: z.string().min(1),
    PGPASSWORD: z.string().min(1),
    PGHOST: z.string().min(1),
    PGPORT: z.coerce.number().min(1).max(65535),
    PGDATABASE: z.string().min(1),

    PORT: z.coerce.number().default(3000),

    JWT_SECRET: z.string().min(32),

    TRUST_PROXY_DEPTH: z.coerce.number().int().nonnegative(),

    FRONTEND_BASE_URL: z.url(),

    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
});

export const config = parseEnv(envSchema);
