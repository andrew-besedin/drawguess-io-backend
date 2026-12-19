import { RequestHandler } from 'express';

import { statsService } from '@/services/stats.service';
import { Services } from '@/services/types';
import { Controllers } from '@/controllers/types';
import { LeaderboardSortBy } from '@/entities/user-stats.entity';
import { assertNever } from '@/utils/assert-never';

class StatsController {
    private mapSortBy = (
        sortBy: LeaderboardSortBy,
    ): Controllers.Responses.GetLeaderboardDTOSortBy => {
        switch (sortBy) {
            case LeaderboardSortBy.SCORE:
                return Controllers.Responses.GetLeaderboardDTOSortBy.SCORE;
            case LeaderboardSortBy.WINS:
                return Controllers.Responses.GetLeaderboardDTOSortBy.WINS;
            default:
                return assertNever(sortBy);
        }
    };

    private mapStats = (
        stats: Services.Responses.StatsDTOData,
    ): Controllers.Responses.StatsDTOData => ({
        gamesPlayed: stats.gamesPlayed,
        wins: stats.wins,
        totalScore: stats.totalScore,
        wordsGuessed: stats.wordsGuessed,
        wordsDrawn: stats.wordsDrawn,
    });

    getLeaderboard: RequestHandler<
        unknown,
        Controllers.Responses.GetLeaderboardResponse,
        unknown,
        Controllers.Params.GetLeaderboardQueryDTO
    > = async (req, res) => {
        const { sortBy, limit, offset } = req.query;

        const getLeaderboardResult = await statsService.getLeaderboard({ sortBy, limit, offset });

        if (!getLeaderboardResult.success) {
            const errorCode = getLeaderboardResult.data;

            if (errorCode === Services.Responses.GetLeaderboardErrorCode.INVALID_PARAMS) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.GetLeaderboardErrorCode.INVALID_PARAMS },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const leaderboard = getLeaderboardResult.data;

        res.status(200).send({
            success: true,
            result: {
                sortBy: this.mapSortBy(leaderboard.sortBy),
                limit: leaderboard.limit,
                offset: leaderboard.offset,
                entries: leaderboard.entries.map((entry) => ({
                    place: entry.place,
                    displayName: entry.displayName,
                    stats: this.mapStats(entry.stats),
                })),
            },
        });
    };

    getUserProfile: RequestHandler<
        Controllers.Params.GetUserProfileParamsDTO,
        Controllers.Responses.GetUserProfileResponse
    > = async (req, res) => {
        const getUserProfileResult = await statsService.getUserProfile({
            displayName: req.params.name,
        });

        if (!getUserProfileResult.success) {
            const errorCode = getUserProfileResult.data;

            if (errorCode === Services.Responses.GetUserProfileErrorCode.USER_NOT_FOUND) {
                res.status(404).send({
                    success: false,
                    error: { code: Controllers.Responses.GetUserProfileErrorCode.USER_NOT_FOUND },
                });
                return;
            }

            assertNever(errorCode);
            return;
        }

        const profile = getUserProfileResult.data;

        res.status(200).send({
            success: true,
            result: {
                displayName: profile.displayName,
                registeredAt: profile.registeredAt.toISOString(),
                stats: this.mapStats(profile.stats),
            },
        });
    };
}

export const statsController = new StatsController();
