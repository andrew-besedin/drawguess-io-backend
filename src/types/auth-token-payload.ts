import z from 'zod';

export const authTokenPayloadSchema = z.object({
    id: z.string(),
    displayName: z.string(),
});

export type AuthTokenPayload = z.infer<typeof authTokenPayloadSchema>;
