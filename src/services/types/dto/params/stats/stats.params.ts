export type RecordGameDTOPlayer = {
    userId: string;
    place: number;
    score: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export type RecordGameDTO = {
    categoryId: number;
    rounds: number;
    playersCount: number;
    startedAt: Date;
    finishedAt: Date;
    registeredPlayers: RecordGameDTOPlayer[];
};

export type GetLeaderboardDTO = {
    sortBy?: string;
    limit?: string;
    offset?: string;
};

export type GetUserProfileDTO = {
    displayName: string;
};
