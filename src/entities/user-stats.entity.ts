export enum LeaderboardSortBy {
    SCORE = 'SCORE',
    WINS = 'WINS',
}

type UserStatsState = {
    userId: string;
    gamesPlayed: number;
    wins: number;
    totalScore: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export class UserStats {
    private state: UserStatsState;

    constructor(params: {
        userId: string;
        gamesPlayed: number;
        wins: number;
        totalScore: number;
        wordsGuessed: number;
        wordsDrawn: number;
    }) {
        this.state = {
            ...params,
        };
    }

    static empty = (userId: string): UserStats =>
        new UserStats({
            userId,
            gamesPlayed: 0,
            wins: 0,
            totalScore: 0,
            wordsGuessed: 0,
            wordsDrawn: 0,
        });

    get userId(): string {
        return this.state.userId;
    }

    get gamesPlayed(): number {
        return this.state.gamesPlayed;
    }

    get wins(): number {
        return this.state.wins;
    }

    get totalScore(): number {
        return this.state.totalScore;
    }

    get wordsGuessed(): number {
        return this.state.wordsGuessed;
    }

    get wordsDrawn(): number {
        return this.state.wordsDrawn;
    }
}
