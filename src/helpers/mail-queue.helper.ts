import { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';

import { MAIL_QUEUE_NAME } from '@/constants';
import { MailQueueMessage, MailQueueMessageType } from '@/types/mail-queue-message';
import { rabbitMQUtils } from '@/utils/rabbitmq';

class MailQueueHelper {
    private PUBLISH_TIMEOUT_MS = 30 * 1000;

    private channelWrapper: ChannelWrapper = rabbitMQUtils.createConnection().createChannel({
        json: true,
        publishTimeout: this.PUBLISH_TIMEOUT_MS,
        setup: async (channel: ConfirmChannel) => {
            await channel.assertQueue(MAIL_QUEUE_NAME, { durable: true });
        },
    });

    private enqueue = async (message: MailQueueMessage): Promise<void> => {
        await this.channelWrapper.sendToQueue(MAIL_QUEUE_NAME, message, { persistent: true });
    };

    enqueueEmailVerification = ({
        to,
        displayName,
        link,
    }: {
        to: string;
        displayName: string;
        link: string;
    }): Promise<void> =>
        this.enqueue({
            type: MailQueueMessageType.EMAIL_VERIFICATION,
            to,
            displayName,
            link,
        });

    enqueuePasswordReset = ({
        to,
        displayName,
        link,
    }: {
        to: string;
        displayName: string;
        link: string;
    }): Promise<void> =>
        this.enqueue({
            type: MailQueueMessageType.PASSWORD_RESET,
            to,
            displayName,
            link,
        });
}

export const mailQueueHelper = new MailQueueHelper();
