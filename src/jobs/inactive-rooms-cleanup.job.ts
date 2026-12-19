import { setTimeout as setTimeoutPromise } from 'timers/promises';

import { roomsService } from '@/services/rooms.service';
import { logger } from '@/utils/logger';

const CLEANUP_INTERVAL_MS = 60 * 1000;

export const startInactiveRoomsCleanupJobLoop = (): void => {
    (async () => {
        while (true) {
            await setTimeoutPromise(CLEANUP_INTERVAL_MS);

            try {
                roomsService.cleanupInactiveRooms();
            } catch (error) {
                logger.error(
                    'startInactiveRoomsCleanupJobLoop -> Error occurred. Waiting for the next retry:',
                );
                logger.error(error);
            }
        }
    })();
};
