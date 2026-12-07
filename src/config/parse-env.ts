import 'dotenv/config';
import { z } from 'zod';

export const parseEnv = <T extends z.ZodType>(schema: T): z.output<T> => {
    const parsed = schema.safeParse(process.env);

    if (!parsed.success) {
        console.error('Invalid environment variables:');
        console.error(z.treeifyError(parsed.error));
        throw new Error('Invalid environment variables.');
    }

    return parsed.data;
};
