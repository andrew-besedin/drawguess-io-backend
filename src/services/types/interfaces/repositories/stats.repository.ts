import { LeaderboardSortBy, UserStats } from '@/entities/user-stats.entity';
import { RepositoryQueryMethodOptions } from './shared/types';

export type GameRecordPlayerEntry = {
    userId: string;
    place: number;
    score: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export type GameRecordEntry = {
    categoryId: number;
    rounds: number;
    playersCount: number;
    startedAt: Date;
    finishedAt: Date;
    registeredPlayers: GameRecordPlayerEntry[];
};

export type LeaderboardEntry = {
    displayName: string;
    stats: UserStats;
};

export interface IStatsRepository {
    recordGame(game: GameRecordEntry, params?: RepositoryQueryMethodOptions): Promise<void>;
    findByUserId(userId: string): Promise<UserStats | null>;
    findLeaderboard(params: {
        sortBy: LeaderboardSortBy;
        limit: number;
        offset: number;
    }): Promise<LeaderboardEntry[]>;
}
