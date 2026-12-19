import z from 'zod';

export const GOOGLE_SIGNUP_TOKEN_TYPE = 'GOOGLE_SIGNUP';

export const googleSignupTokenPayloadSchema = z.object({
    type: z.literal(GOOGLE_SIGNUP_TOKEN_TYPE),
    googleId: z.string(),
    email: z.string(),
});

export type GoogleSignupTokenPayload = z.infer<typeof googleSignupTokenPayloadSchema>;
