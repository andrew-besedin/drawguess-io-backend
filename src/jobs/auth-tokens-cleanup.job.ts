import { setTimeout as setTimeoutPromise } from 'timers/promises';

import { authService } from '@/services/auth.service';
import { logger } from '@/utils/logger';

const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export const startAuthTokensCleanupJobLoop = (): void => {
    (async () => {
        while (true) {
            try {
                await authService.deleteExpiredTokens();
            } catch (error) {
                logger.error(
                    'startAuthTokensCleanupJobLoop -> Error occurred. Waiting for the next retry:',
                );
                logger.error(error);
            }

            await setTimeoutPromise(CLEANUP_INTERVAL_MS);
        }
    })();
};
