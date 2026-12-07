import { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { z } from 'zod';

import { MAIL_QUEUE_NAME } from '@/constants';
import { mailerHelper } from '@/helpers/mailer.helper';
import {
    MailQueueMessage,
    MailQueueMessageType,
    mailQueueMessageSchema,
} from '@/types/mail-queue-message';
import { assertNever } from '@/utils/assert-never';
import { logger } from '@/utils/logger';
import { rabbitMQUtils } from '@/utils/rabbitmq';

const connection = rabbitMQUtils.createConnection();

const channelWrapper = connection.createChannel({
    setup: async (channel: ConfirmChannel) => {
        await channel.assertQueue(MAIL_QUEUE_NAME, { durable: true });
    },
});

const sendMail = (message: MailQueueMessage): Promise<void> => {
    switch (message.type) {
        case MailQueueMessageType.EMAIL_VERIFICATION:
            return mailerHelper.sendEmailVerification({
                to: message.to,
                displayName: message.displayName,
                link: message.link,
            });
        case MailQueueMessageType.PASSWORD_RESET:
            return mailerHelper.sendPasswordReset({
                to: message.to,
                displayName: message.displayName,
                link: message.link,
            });
        default:
            return assertNever(message);
    }
};

const parseMessage = (rawMessage: ConsumeMessage): MailQueueMessage | null => {
    let payload: unknown;

    try {
        payload = JSON.parse(rawMessage.content.toString('utf-8'));
    } catch {
        logger.error('handleMessage -> Mail queue message is not a valid JSON, dropping it');
        return null;
    }

    const parseResult = mailQueueMessageSchema.safeParse(payload);

    if (!parseResult.success) {
        logger.error('handleMessage -> Invalid mail queue message, dropping it:');
        logger.error(z.treeifyError(parseResult.error));
        return null;
    }

    return parseResult.data;
};

const handleMessage = async (rawMessage: ConsumeMessage): Promise<void> => {
    try {
        const message = parseMessage(rawMessage);

        if (message === null) {
            return;
        }

        try {
            await sendMail(message);
            logger.info(`handleMessage -> ${message.type} email sent`);
        } catch (error) {
            logger.error(`handleMessage -> Failed to send ${message.type} email, dropping it:`);
            logger.error(error);
        }
    } finally {
        channelWrapper.ack(rawMessage);
    }
};

const shutdown = async (): Promise<void> => {
    logger.info('Mailer worker is shutting down...');

    await channelWrapper.close();
    await connection.close();

    process.exit(0);
};

(async () => {
    await channelWrapper.consume(
        MAIL_QUEUE_NAME,
        (rawMessage) => {
            handleMessage(rawMessage).catch((error: unknown) => {
                logger.error('handleMessage -> Unexpected error:');
                logger.error(error);
            });
        },
        { prefetch: 1 },
    );

    logger.info(`> Mailer worker is consuming the "${MAIL_QUEUE_NAME}" queue`);

    process.once('SIGINT', () => {
        void shutdown();
    });

    process.once('SIGTERM', () => {
        void shutdown();
    });
})();
