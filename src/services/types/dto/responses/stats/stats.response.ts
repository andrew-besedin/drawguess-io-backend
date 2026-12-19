import { LeaderboardSortBy } from '@/entities/user-stats.entity';

export type StatsDTOData = {
    gamesPlayed: number;
    wins: number;
    totalScore: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export type RecordGameDTO = {
    success: true;
    data: null;
};

export enum GetLeaderboardErrorCode {
    INVALID_PARAMS = 'INVALID_PARAMS',
}

export type GetLeaderboardDTOEntry = {
    place: number;
    displayName: string;
    stats: StatsDTOData;
};

export type GetLeaderboardDTOData = {
    sortBy: LeaderboardSortBy;
    limit: number;
    offset: number;
    entries: GetLeaderboardDTOEntry[];
};

export type GetLeaderboardSuccessDTO = {
    success: true;
    data: GetLeaderboardDTOData;
};

export type GetLeaderboardErrorDTO = {
    success: false;
    data: GetLeaderboardErrorCode;
};

export type GetLeaderboardDTO = GetLeaderboardSuccessDTO | GetLeaderboardErrorDTO;

export enum GetUserProfileErrorCode {
    USER_NOT_FOUND = 'USER_NOT_FOUND',
}

export type GetUserProfileDTOData = {
    displayName: string;
    registeredAt: Date;
    stats: StatsDTOData;
};

export type GetUserProfileSuccessDTO = {
    success: true;
    data: GetUserProfileDTOData;
};

export type GetUserProfileErrorDTO = {
    success: false;
    data: GetUserProfileErrorCode;
};

export type GetUserProfileDTO = GetUserProfileSuccessDTO | GetUserProfileErrorDTO;
