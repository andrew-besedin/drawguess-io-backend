import pino from 'pino';

import { sharedConfig } from '@/config/shared';

export const logger = pino({
    level: sharedConfig.LOG_LEVEL ?? (sharedConfig.NODE_ENV === 'production' ? 'info' : 'trace'),
    transport:
        sharedConfig.NODE_ENV === 'production'
            ? undefined
            : {
                  target: 'pino-pretty',
                  options: {
                      colorize: true,
                      ignore: 'pid,hostname',
                  },
              },
});
