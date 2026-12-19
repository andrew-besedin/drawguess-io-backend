import z from 'zod';

export const GUEST_TOKEN_TYPE = 'GUEST';

export const guestTokenPayloadSchema = z.object({
    type: z.literal(GUEST_TOKEN_TYPE),
    guestId: z.string(),
    displayName: z.string(),
});

export type GuestTokenPayload = z.infer<typeof guestTokenPayloadSchema>;
