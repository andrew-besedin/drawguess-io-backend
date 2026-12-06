import pino from 'pino';

import { config } from '@/config';

export const logger = pino({
    level: config.LOG_LEVEL ?? (config.NODE_ENV === 'production' ? 'info' : 'trace'),
    transport:
        config.NODE_ENV === 'production'
            ? undefined
            : {
                  target: 'pino-pretty',
                  options: {
                      colorize: true,
                      ignore: 'pid,hostname',
                  },
              },
});
