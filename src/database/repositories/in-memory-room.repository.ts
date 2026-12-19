import { Room } from '@/entities/room.entity';
import { IRoomRepository } from '@/services/types/interfaces/repositories/room.repository';

export class InMemoryRoomRepository implements IRoomRepository {
    private rooms = new Map<string, Room>();

    findByCode = (code: string): Room | null => this.rooms.get(code) ?? null;

    findAll = (): Room[] => [...this.rooms.values()];

    exists = (code: string): boolean => this.rooms.has(code);

    save = (room: Room): void => {
        this.rooms.set(room.code, room);
    };

    delete = (code: string): void => {
        this.rooms.delete(code);
    };
}

export const inMemoryRoomRepository = new InMemoryRoomRepository();
