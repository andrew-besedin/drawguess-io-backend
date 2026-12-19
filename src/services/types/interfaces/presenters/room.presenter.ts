import { Room } from '@/entities/room.entity';
import { RoomEvent } from '@/entities/room-events';

export interface IRoomPresenter {
    publish(room: Room, events: RoomEvent[]): void;
    sendSnapshot(room: Room, playerId: string): void;
}
