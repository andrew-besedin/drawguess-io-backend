export interface IRoomTimers {
    schedule(params: { roomCode: string; key: string; at: number; callback: () => void }): void;
    cancel(params: { roomCode: string; keyPrefix: string }): void;
    cancelAll(roomCode: string): void;
}
