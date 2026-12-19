export const ROOM_SETTINGS_LIMITS = {
    MIN_MAX_PLAYERS: 2,
    MAX_MAX_PLAYERS: 12,
    MIN_ROUNDS: 1,
    MAX_ROUNDS: 10,
    MIN_DRAW_TIME_SECONDS: 30,
    MAX_DRAW_TIME_SECONDS: 180,
    DRAW_TIME_STEP_SECONDS: 10,
} as const;

export const DEFAULT_ROOM_SETTINGS = {
    maxPlayers: 8,
    rounds: 3,
    drawTimeSeconds: 80,
    hintsEnabled: true,
} as const;

type RoomSettingsState = {
    maxPlayers: number;
    rounds: number;
    drawTimeSeconds: number;
    hintsEnabled: boolean;
    categoryId: number;
};

const isIntegerInRange = (value: number, min: number, max: number): boolean =>
    Number.isInteger(value) && value >= min && value <= max;

export class RoomSettings {
    private state: RoomSettingsState;

    private constructor(params: RoomSettingsState) {
        this.state = {
            ...params,
        };
    }

    static create = (params: {
        maxPlayers: number;
        rounds: number;
        drawTimeSeconds: number;
        hintsEnabled: boolean;
        categoryId: number;
    }): RoomSettings | null => {
        const limits = ROOM_SETTINGS_LIMITS;

        const isValid =
            isIntegerInRange(params.maxPlayers, limits.MIN_MAX_PLAYERS, limits.MAX_MAX_PLAYERS) &&
            isIntegerInRange(params.rounds, limits.MIN_ROUNDS, limits.MAX_ROUNDS) &&
            isIntegerInRange(
                params.drawTimeSeconds,
                limits.MIN_DRAW_TIME_SECONDS,
                limits.MAX_DRAW_TIME_SECONDS,
            ) &&
            params.drawTimeSeconds % limits.DRAW_TIME_STEP_SECONDS === 0 &&
            Number.isInteger(params.categoryId) &&
            params.categoryId > 0;

        return isValid ? new RoomSettings(params) : null;
    };

    get maxPlayers(): number {
        return this.state.maxPlayers;
    }

    get rounds(): number {
        return this.state.rounds;
    }

    get drawTimeSeconds(): number {
        return this.state.drawTimeSeconds;
    }

    get drawTimeMs(): number {
        return this.state.drawTimeSeconds * 1000;
    }

    get hintsEnabled(): boolean {
        return this.state.hintsEnabled;
    }

    get categoryId(): number {
        return this.state.categoryId;
    }
}
