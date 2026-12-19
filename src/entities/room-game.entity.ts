export type RoomGamePlayerStats = {
    score: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

type RoomGameState = {
    id: string;
    categoryId: number;
    roundsTotal: number;
    round: number;
    drawerQueue: string[];
    usedWords: Set<string>;
    startedAt: number;
    playerStats: Map<string, RoomGamePlayerStats>;
};

export class RoomGame {
    private state: RoomGameState;

    constructor(params: {
        id: string;
        categoryId: number;
        roundsTotal: number;
        startedAt: number;
    }) {
        this.state = {
            ...params,
            round: 0,
            drawerQueue: [],
            usedWords: new Set(),
            playerStats: new Map(),
        };
    }

    get id(): string {
        return this.state.id;
    }

    get categoryId(): number {
        return this.state.categoryId;
    }

    get roundsTotal(): number {
        return this.state.roundsTotal;
    }

    get round(): number {
        return this.state.round;
    }

    get startedAt(): number {
        return this.state.startedAt;
    }

    get usedWords(): string[] {
        return [...this.state.usedWords];
    }

    get isLastRoundFinished(): boolean {
        return this.state.round >= this.state.roundsTotal && this.state.drawerQueue.length === 0;
    }

    startNextRound = ({ playerIds }: { playerIds: string[] }): void => {
        this.state.round += 1;
        this.state.drawerQueue = [...playerIds];
    };

    takeNextDrawerId = (): string | null => this.state.drawerQueue.shift() ?? null;

    hasQueuedDrawers = (): boolean => this.state.drawerQueue.length > 0;

    markWordUsed = (word: string): void => {
        this.state.usedWords.add(word);
    };

    getPlayerStats = (playerId: string): RoomGamePlayerStats =>
        this.state.playerStats.get(playerId) ?? { score: 0, wordsGuessed: 0, wordsDrawn: 0 };

    private updatePlayerStats = (
        playerId: string,
        update: (stats: RoomGamePlayerStats) => RoomGamePlayerStats,
    ): void => {
        this.state.playerStats.set(playerId, update(this.getPlayerStats(playerId)));
    };

    addScore = (playerId: string, points: number): void => {
        this.updatePlayerStats(playerId, (stats) => ({ ...stats, score: stats.score + points }));
    };

    incrementWordsGuessed = (playerId: string): void => {
        this.updatePlayerStats(playerId, (stats) => ({
            ...stats,
            wordsGuessed: stats.wordsGuessed + 1,
        }));
    };

    incrementWordsDrawn = (playerId: string): void => {
        this.updatePlayerStats(playerId, (stats) => ({
            ...stats,
            wordsDrawn: stats.wordsDrawn + 1,
        }));
    };
}
