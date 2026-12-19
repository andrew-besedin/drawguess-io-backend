import { Op, OrderItem } from 'sequelize';

import {
    GameRecordEntry,
    IStatsRepository,
    LeaderboardEntry,
} from '@/services/types/interfaces/repositories/stats.repository';
import { RepositoryQueryMethodOptions } from '@/services/types/interfaces/repositories/shared/types';
import { LeaderboardSortBy, UserStats } from '@/entities/user-stats.entity';
import { GameSequelize } from '@/database/schemes/game.scheme';
import { GamePlayerSequelize } from '@/database/schemes/game-player.scheme';
import {
    USER_STATS_USER_ASSOCIATION,
    UserStatsSequelize,
} from '@/database/schemes/user-stats.scheme';
import { UserSequelize } from '@/database/schemes/user.scheme';
import { assertNever } from '@/utils/assert-never';

export class StatsRepository implements IStatsRepository {
    private mapRowToEntity = (userStatsRow: UserStatsSequelize): UserStats =>
        new UserStats({
            userId: userStatsRow.user_id,
            gamesPlayed: userStatsRow.games_played,
            wins: userStatsRow.wins,
            totalScore: userStatsRow.total_score,
            wordsGuessed: userStatsRow.words_guessed,
            wordsDrawn: userStatsRow.words_drawn,
        });

    private mapSortByToOrder = (sortBy: LeaderboardSortBy): OrderItem[] => {
        switch (sortBy) {
            case LeaderboardSortBy.SCORE:
                return [
                    ['total_score', 'DESC'],
                    ['wins', 'DESC'],
                ];
            case LeaderboardSortBy.WINS:
                return [
                    ['wins', 'DESC'],
                    ['total_score', 'DESC'],
                ];
            default:
                return assertNever(sortBy);
        }
    };

    recordGame = async (
        game: GameRecordEntry,
        { transaction }: RepositoryQueryMethodOptions = {},
    ): Promise<void> => {
        const gameRow = await GameSequelize.create(
            {
                category_id: game.categoryId,
                rounds: game.rounds,
                players_count: game.playersCount,
                started_at: game.startedAt,
                finished_at: game.finishedAt,
            },
            { transaction },
        );

        if (game.registeredPlayers.length === 0) {
            return;
        }

        await GamePlayerSequelize.bulkCreate(
            game.registeredPlayers.map((player) => ({
                game_id: gameRow.id,
                user_id: player.userId,
                place: player.place,
                score: player.score,
                words_guessed: player.wordsGuessed,
                words_drawn: player.wordsDrawn,
            })),
            { transaction },
        );

        await UserStatsSequelize.bulkCreate(
            game.registeredPlayers.map((player) => ({ user_id: player.userId })),
            { ignoreDuplicates: true, transaction },
        );

        for (const player of game.registeredPlayers) {
            await UserStatsSequelize.increment(
                {
                    games_played: 1,
                    wins: player.place === 1 ? 1 : 0,
                    total_score: player.score,
                    words_guessed: player.wordsGuessed,
                    words_drawn: player.wordsDrawn,
                },
                { where: { user_id: player.userId }, transaction },
            );
        }
    };

    findByUserId = async (userId: string): Promise<UserStats | null> => {
        const userStatsRow = await UserStatsSequelize.findOne({ where: { user_id: userId } });

        return userStatsRow === null ? null : this.mapRowToEntity(userStatsRow);
    };

    findLeaderboard = async ({
        sortBy,
        limit,
        offset,
    }: {
        sortBy: LeaderboardSortBy;
        limit: number;
        offset: number;
    }): Promise<LeaderboardEntry[]> => {
        const userStatsRows = await UserStatsSequelize.findAll({
            where: { games_played: { [Op.gt]: 0 } },
            include: [
                {
                    model: UserSequelize,
                    as: USER_STATS_USER_ASSOCIATION,
                    attributes: ['display_name'],
                    required: true,
                },
            ],
            order: [
                ...this.mapSortByToOrder(sortBy),
                [{ model: UserSequelize, as: USER_STATS_USER_ASSOCIATION }, 'display_name', 'ASC'],
            ],
            limit,
            offset,
        });

        return userStatsRows.map((userStatsRow) => ({
            displayName: userStatsRow.user?.display_name ?? '',
            stats: this.mapRowToEntity(userStatsRow),
        }));
    };
}

export const statsRepository = new StatsRepository();
