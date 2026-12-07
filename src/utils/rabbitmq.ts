import amqp, { AmqpConnectionManager } from 'amqp-connection-manager';

import { sharedConfig } from '@/config/shared';
import { logger } from '@/utils/logger';

class RabbitMQUtils {
    createConnection = (): AmqpConnectionManager => {
        const connection = amqp.connect([
            {
                protocol: 'amqp',
                hostname: sharedConfig.RABBITMQ_HOST,
                port: sharedConfig.RABBITMQ_PORT,
                username: sharedConfig.RABBITMQ_USER,
                password: sharedConfig.RABBITMQ_PASSWORD,
            },
        ]);

        connection.on('connect', () => {
            logger.info('Connected to RabbitMQ');
        });

        connection.on('disconnect', ({ err }) => {
            logger.warn('Disconnected from RabbitMQ:');
            logger.warn(err);
        });

        return connection;
    };
}

export const rabbitMQUtils = new RabbitMQUtils();
