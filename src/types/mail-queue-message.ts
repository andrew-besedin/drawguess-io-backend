import z from 'zod';

export enum MailQueueMessageType {
    EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
    PASSWORD_RESET = 'PASSWORD_RESET',
}

export const mailQueueMessageSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal(MailQueueMessageType.EMAIL_VERIFICATION),
        to: z.string(),
        displayName: z.string(),
        link: z.string(),
    }),
    z.object({
        type: z.literal(MailQueueMessageType.PASSWORD_RESET),
        to: z.string(),
        displayName: z.string(),
        link: z.string(),
    }),
]);

export type MailQueueMessage = z.infer<typeof mailQueueMessageSchema>;
