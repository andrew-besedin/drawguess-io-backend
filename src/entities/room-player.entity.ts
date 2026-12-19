type RoomPlayerState = {
    id: string;
    displayName: string;
    isGuest: boolean;
    userId: string | null;
    joinedAt: number;
    isConnected: boolean;
    disconnectedAt: number | null;
};

export class RoomPlayer {
    private state: RoomPlayerState;

    constructor(params: {
        id: string;
        displayName: string;
        isGuest: boolean;
        userId: string | null;
        joinedAt: number;
    }) {
        this.state = {
            ...params,
            isConnected: true,
            disconnectedAt: null,
        };
    }

    get id(): string {
        return this.state.id;
    }

    get displayName(): string {
        return this.state.displayName;
    }

    get isGuest(): boolean {
        return this.state.isGuest;
    }

    get userId(): string | null {
        return this.state.userId;
    }

    get joinedAt(): number {
        return this.state.joinedAt;
    }

    get isConnected(): boolean {
        return this.state.isConnected;
    }

    get disconnectedAt(): number | null {
        return this.state.disconnectedAt;
    }

    markConnected = (): void => {
        this.state.isConnected = true;
        this.state.disconnectedAt = null;
    };

    markDisconnected = ({ now }: { now: number }): void => {
        this.state.isConnected = false;
        this.state.disconnectedAt = now;
    };
}
