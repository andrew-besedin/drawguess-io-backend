import { z } from 'zod';

import { sequelize } from '@/database/sequelize';
import { statsRepository } from '@/database/repositories/stats.repository';
import { userRepository } from '@/database/repositories/user.repository';
import { LeaderboardSortBy, UserStats } from '@/entities/user-stats.entity';
import { Services } from '@/services/types';
import { IStatsRepository } from '@/services/types/interfaces/repositories/stats.repository';
import { IUserRepository } from '@/services/types/interfaces/repositories/user.repository';

class StatsService {
    private readonly DEFAULT_LEADERBOARD_LIMIT = 50;
    private readonly MAX_LEADERBOARD_LIMIT = 100;

    private readonly statsRepository: IStatsRepository = statsRepository;
    private readonly userRepository: IUserRepository = userRepository;

    private mapStatsData = (stats: UserStats): Services.Responses.StatsDTOData => ({
        gamesPlayed: stats.gamesPlayed,
        wins: stats.wins,
        totalScore: stats.totalScore,
        wordsGuessed: stats.wordsGuessed,
        wordsDrawn: stats.wordsDrawn,
    });

    recordGame = async (
        params: Services.Params.RecordGameDTO,
    ): Promise<Services.Responses.RecordGameDTO> => {
        await sequelize.transaction(async (transaction) => {
            await this.statsRepository.recordGame(params, { transaction });
        });

        return {
            success: true,
            data: null,
        };
    };

    private validateGetLeaderboardParams = (
        params: Services.Params.GetLeaderboardDTO,
    ):
        | { success: true; data: { sortBy: LeaderboardSortBy; limit: number; offset: number } }
        | Services.Responses.GetLeaderboardErrorDTO => {
        const getLeaderboardParamsSchema = z.object({
            sortBy: z.enum(LeaderboardSortBy).default(LeaderboardSortBy.SCORE),
            limit: z.coerce
                .number()
                .int()
                .min(1)
                .max(this.MAX_LEADERBOARD_LIMIT)
                .default(this.DEFAULT_LEADERBOARD_LIMIT),
            offset: z.coerce.number().int().min(0).default(0),
        });

        const paramsParseResult = getLeaderboardParamsSchema.safeParse(params);

        if (!paramsParseResult.success) {
            return {
                success: false,
                data: Services.Responses.GetLeaderboardErrorCode.INVALID_PARAMS,
            };
        }

        return {
            success: true,
            data: paramsParseResult.data,
        };
    };

    getLeaderboard = async (
        params: Services.Params.GetLeaderboardDTO,
    ): Promise<Services.Responses.GetLeaderboardDTO> => {
        const validateParamsResult = this.validateGetLeaderboardParams(params);

        if (!validateParamsResult.success) {
            return validateParamsResult;
        }

        const { sortBy, limit, offset } = validateParamsResult.data;

        const leaderboardEntries = await this.statsRepository.findLeaderboard({
            sortBy,
            limit,
            offset,
        });

        return {
            success: true,
            data: {
                sortBy,
                limit,
                offset,
                entries: leaderboardEntries.map((entry, index) => ({
                    place: offset + index + 1,
                    displayName: entry.displayName,
                    stats: this.mapStatsData(entry.stats),
                })),
            },
        };
    };

    getUserProfile = async ({
        displayName,
    }: Services.Params.GetUserProfileDTO): Promise<Services.Responses.GetUserProfileDTO> => {
        const user = await this.userRepository.findOneByDisplayNameInsensitive(
            displayName.trim(),
        );

        if (user === null) {
            return {
                success: false,
                data: Services.Responses.GetUserProfileErrorCode.USER_NOT_FOUND,
            };
        }

        const stats = (await this.statsRepository.findByUserId(user.id)) ?? UserStats.empty(user.id);

        return {
            success: true,
            data: {
                displayName: user.displayName,
                registeredAt: user.createdAt,
                stats: this.mapStatsData(stats),
            },
        };
    };
}

export const statsService = new StatsService();
