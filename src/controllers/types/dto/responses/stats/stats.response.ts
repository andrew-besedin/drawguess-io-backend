import { ServerResponse } from '@/controllers/types/dto/responses/shared/responses-typing/response';
import { GetServerError } from '@/controllers/types/dto/responses/shared/shared.response';
import { ValidateErrorSubType } from '@/controllers/types/dto/responses/shared/responses-typing/error-response';

export type StatsDTOData = {
    gamesPlayed: number;
    wins: number;
    totalScore: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export enum GetLeaderboardDTOSortBy {
    SCORE = 'SCORE',
    WINS = 'WINS',
}

export type GetLeaderboardDTOData = {
    sortBy: GetLeaderboardDTOSortBy;
    limit: number;
    offset: number;
    entries: {
        place: number;
        displayName: string;
        stats: StatsDTOData;
    }[];
};

export enum GetLeaderboardErrorCode {
    INVALID_PARAMS = 'INVALID_PARAMS',
}

export type GetLeaderboardResponse = ServerResponse<
    GetLeaderboardDTOData,
    GetServerError<ValidateErrorSubType<{ code: GetLeaderboardErrorCode }>>
>;

export type GetUserProfileDTOData = {
    displayName: string;
    registeredAt: string;
    stats: StatsDTOData;
};

export enum GetUserProfileErrorCode {
    USER_NOT_FOUND = 'USER_NOT_FOUND',
}

export type GetUserProfileResponse = ServerResponse<
    GetUserProfileDTOData,
    GetServerError<ValidateErrorSubType<{ code: GetUserProfileErrorCode }>>
>;
