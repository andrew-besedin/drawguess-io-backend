import { Room } from '@/entities/room.entity';

export interface IRoomRepository {
    findByCode(code: string): Room | null;
    findAll(): Room[];
    exists(code: string): boolean;
    save(room: Room): void;
    delete(code: string): void;
}
