import * as SocketIO from 'socket.io';
import proxyaddr from 'proxy-addr';
import { RateLimiterMemory } from 'rate-limiter-flexible';

import { config } from '@/config';
import { logger } from '@/utils/logger';

const FRONTEND_ORIGIN = new URL(config.FRONTEND_BASE_URL).origin;

export const socketIOServer = new SocketIO.Server({
    allowRequest: (req, callback) => {
        callback(null, req.headers.origin === FRONTEND_ORIGIN);
    },
});

const TOO_MANY_REQUESTS_ERROR_MESSAGE = 'TOO_MANY_REQUESTS';

const defaultSocketRateLimiter = new RateLimiterMemory({
    points: 120,
    duration: 1,
});

function getSocketClientIp(socket: SocketIO.Socket) {
    const clientIp = proxyaddr(socket.request, (_, i) => i < config.TRUST_PROXY_DEPTH);

    return clientIp;
}

const socketRateLimiterMiddleware = (socket: SocketIO.Socket, next: (_err?: Error) => void) => {
    const socketRateLimit = defaultSocketRateLimiter;

    const clientIp = getSocketClientIp(socket);

    socketRateLimit
        .consume(clientIp)
        .then(() => next())
        .catch(() => {
            next(new Error(TOO_MANY_REQUESTS_ERROR_MESSAGE));
        });
};

socketIOServer.use((socket, next) => socketRateLimiterMiddleware(socket, next));

socketIOServer.on('connection', (socket) => {
    socket.use((_, next) => socketRateLimiterMiddleware(socket, next));

    socket.on('error', (error) => {
        if (error instanceof Error && error.message === TOO_MANY_REQUESTS_ERROR_MESSAGE) {
            return;
        }

        logger.error(`Socket.io error:`);
        logger.error(error);
    });
});
