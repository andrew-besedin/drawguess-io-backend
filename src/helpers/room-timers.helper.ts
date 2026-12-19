import { IRoomTimers } from '@/services/types/interfaces/helpers/room-timers';
import { logger } from '@/utils/logger';

class RoomTimersHelper implements IRoomTimers {
    private timers = new Map<string, Map<string, NodeJS.Timeout>>();

    private getRoomTimers = (roomCode: string): Map<string, NodeJS.Timeout> => {
        let roomTimers = this.timers.get(roomCode);

        if (roomTimers === undefined) {
            roomTimers = new Map();
            this.timers.set(roomCode, roomTimers);
        }

        return roomTimers;
    };

    schedule = ({
        roomCode,
        key,
        at,
        callback,
    }: {
        roomCode: string;
        key: string;
        at: number;
        callback: () => void;
    }): void => {
        const roomTimers = this.getRoomTimers(roomCode);

        const existingTimer = roomTimers.get(key);

        if (existingTimer !== undefined) {
            clearTimeout(existingTimer);
        }

        const timer = setTimeout(
            () => {
                roomTimers.delete(key);

                try {
                    callback();
                } catch (error) {
                    logger.error(`roomTimers -> Timer "${key}" of room ${roomCode} failed:`);
                    logger.error(error);
                }
            },
            Math.max(at - Date.now(), 0),
        );

        roomTimers.set(key, timer);
    };

    cancel = ({ roomCode, keyPrefix }: { roomCode: string; keyPrefix: string }): void => {
        const roomTimers = this.timers.get(roomCode);

        if (roomTimers === undefined) {
            return;
        }

        [...roomTimers.entries()]
            .filter(([key]) => key.startsWith(keyPrefix))
            .forEach(([key, timer]) => {
                clearTimeout(timer);
                roomTimers.delete(key);
            });
    };

    cancelAll = (roomCode: string): void => {
        const roomTimers = this.timers.get(roomCode);

        if (roomTimers === undefined) {
            return;
        }

        roomTimers.forEach((timer) => clearTimeout(timer));
        this.timers.delete(roomCode);
    };
}

export const roomTimersHelper = new RoomTimersHelper();
