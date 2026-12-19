import { startAuthTokensCleanupJobLoop } from './auth-tokens-cleanup.job';
import { startInactiveRoomsCleanupJobLoop } from './inactive-rooms-cleanup.job';

export const startJobs = (): void => {
    startAuthTokensCleanupJobLoop();
    startInactiveRoomsCleanupJobLoop();
};
