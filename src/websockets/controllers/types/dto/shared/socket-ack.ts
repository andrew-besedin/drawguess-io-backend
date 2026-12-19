import { AppSocket } from '@/websockets/types/socket';

export type { SocketAck, SocketAckResponse } from '@/websockets/types/socket';

export type SocketIOContext = {
    socket: AppSocket;
};
