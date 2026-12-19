import { z } from 'zod';

import { AppSocket, SocketAck, SocketAckResponse } from '@/websockets/types/socket';
import { ServerEvent } from '@/websockets/controllers/types/events/server-events';
import { logger } from '@/utils/logger';

const VALIDATION_ERROR_CODE = 'VALIDATION_ERROR';
const INTERNAL_ERROR_CODE = 'INTERNAL_ERROR';

export const registerSocketHandler = <T>({
    socket,
    event,
    schema,
    handler,
}: {
    socket: AppSocket;
    event: ServerEvent;
    schema: z.ZodType<T>;
    handler: (params: T) => SocketAckResponse | Promise<SocketAckResponse>;
}): void => {
    socket.on(event, (params: unknown, ack: SocketAck) => {
        const respond = (response: SocketAckResponse): void => {
            if (typeof ack === 'function') {
                ack(response);
            }
        };

        const paramsParseResult = schema.safeParse(params ?? {});

        if (!paramsParseResult.success) {
            respond({ success: false, error: { code: VALIDATION_ERROR_CODE } });
            return;
        }

        Promise.resolve()
            .then(() => handler(paramsParseResult.data))
            .then(respond)
            .catch((error: unknown) => {
                logger.error(`Socket.io handler "${event}" failed:`);
                logger.error(error);
                respond({ success: false, error: { code: INTERNAL_ERROR_CODE } });
            });
    });
};
