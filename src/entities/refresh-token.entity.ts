type RefreshTokenState = {
    id: number;
    userId: string;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
    revokedAt: Date | null;
};

export class RefreshToken {
    private state: RefreshTokenState;

    constructor(params: {
        id: number;
        userId: string;
        tokenHash: string;
        familyId: string;
        expiresAt: Date;
        revokedAt: Date | null;
    }) {
        this.state = {
            ...params,
        };
    }

    get id(): number {
        return this.state.id;
    }

    get userId(): string {
        return this.state.userId;
    }

    get tokenHash(): string {
        return this.state.tokenHash;
    }

    get familyId(): string {
        return this.state.familyId;
    }

    get expiresAt(): Date {
        return this.state.expiresAt;
    }

    get revokedAt(): Date | null {
        return this.state.revokedAt;
    }

    get isRevoked(): boolean {
        return this.state.revokedAt !== null;
    }

    isExpired = ({ now }: { now: Date }): boolean => now >= this.state.expiresAt;
}
