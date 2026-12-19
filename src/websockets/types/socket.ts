import * as SocketIO from 'socket.io';
import type { DefaultEventsMap } from 'socket.io';

import { PlayerIdentity } from '@/types/player-identity';
import { ServerEvent } from '@/websockets/controllers/types/events/server-events';

export type SocketData = {
    player: PlayerIdentity;
    roomCode: string | null;
};

export type SocketAckResponse =
    { success: true; result: unknown } | { success: false; error: { code: string } };

export type SocketAck = (response: SocketAckResponse) => void;

export type ClientToServerEvents = {
    [Event in ServerEvent]: (params: unknown, ack: SocketAck) => void;
};

export type AppSocketIOServer = SocketIO.Server<
    ClientToServerEvents,
    DefaultEventsMap,
    DefaultEventsMap,
    SocketData
>;

export type AppSocket = SocketIO.Socket<
    ClientToServerEvents,
    DefaultEventsMap,
    DefaultEventsMap,
    SocketData
>;
