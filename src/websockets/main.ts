import * as SocketIO from 'socket.io';
import proxyaddr from 'proxy-addr';
import { parseCookie } from 'cookie';
import { RateLimiterMemory } from 'rate-limiter-flexible';

import { config } from '@/config';
import { identityHelper } from '@/helpers/identity.helper';
import { logger } from '@/utils/logger';
import { AppSocket, AppSocketIOServer } from '@/websockets/types/socket';
import { webSocketRooms } from '@/websockets/internals/rooms';
import { roomsRouter } from '@/websockets/routes/rooms.router';
import { roomPresenter } from '@/websockets/presenters/room.presenter';

const FRONTEND_ORIGIN = new URL(config.FRONTEND_BASE_URL).origin;

export const socketIOServer: AppSocketIOServer = new SocketIO.Server({
    allowRequest: (req, callback) => {
        const { origin } = req.headers;
        const fetchSite = req.headers['sec-fetch-site'];

        const isAllowedOrigin =
            origin === undefined ? fetchSite !== 'cross-site' : origin === FRONTEND_ORIGIN;

        callback(null, isAllowedOrigin);
    },
});

const TOO_MANY_REQUESTS_ERROR_MESSAGE = 'TOO_MANY_REQUESTS';
const UNAUTHORIZED_ERROR_MESSAGE = 'UNAUTHORIZED';

const defaultSocketRateLimiter = new RateLimiterMemory({
    points: 120,
    duration: 1,
});

function getSocketClientIp(socket: AppSocket) {
    const clientIp = proxyaddr(socket.request, (_, i) => i < config.TRUST_PROXY_DEPTH);

    return clientIp;
}

const socketRateLimiterMiddleware = (socket: AppSocket, next: (_err?: Error) => void) => {
    const socketRateLimit = defaultSocketRateLimiter;

    const clientIp = getSocketClientIp(socket);

    socketRateLimit
        .consume(clientIp)
        .then(() => next())
        .catch(() => {
            next(new Error(TOO_MANY_REQUESTS_ERROR_MESSAGE));
        });
};

const socketIdentityMiddleware = (socket: AppSocket, next: (_err?: Error) => void) => {
    const cookies = parseCookie(socket.request.headers.cookie ?? '');
    const player = identityHelper.resolvePlayer(cookies);

    if (player === null) {
        next(new Error(UNAUTHORIZED_ERROR_MESSAGE));
        return;
    }

    socket.data.player = player;
    socket.data.roomCode = null;

    next();
};

socketIOServer.use((socket, next) => socketRateLimiterMiddleware(socket, next));
socketIOServer.use((socket, next) => socketIdentityMiddleware(socket, next));

socketIOServer.on('connection', (socket) => {
    socket.use((_, next) => socketRateLimiterMiddleware(socket, next));

    socket.join(webSocketRooms.getPlayerGroupName(socket.data.player.id));

    roomsRouter(socket);

    socket.on('error', (error) => {
        if (error instanceof Error && error.message === TOO_MANY_REQUESTS_ERROR_MESSAGE) {
            return;
        }

        logger.error(`Socket.io error:`);
        logger.error(error);
    });
});

roomPresenter.attach(socketIOServer);
