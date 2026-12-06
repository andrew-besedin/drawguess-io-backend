export enum EmailTokenPurpose {
    VERIFY_EMAIL = 'VERIFY_EMAIL',
    RESET_PASSWORD = 'RESET_PASSWORD',
}

type EmailTokenState = {
    id: number;
    userId: string;
    tokenHash: string;
    purpose: EmailTokenPurpose;
    expiresAt: Date;
    usedAt: Date | null;
    createdAt: Date;
};

export class EmailToken {
    private state: EmailTokenState;

    constructor(params: {
        id: number;
        userId: string;
        tokenHash: string;
        purpose: EmailTokenPurpose;
        expiresAt: Date;
        usedAt: Date | null;
        createdAt: Date;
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

    get purpose(): EmailTokenPurpose {
        return this.state.purpose;
    }

    get expiresAt(): Date {
        return this.state.expiresAt;
    }

    get usedAt(): Date | null {
        return this.state.usedAt;
    }

    get createdAt(): Date {
        return this.state.createdAt;
    }

    isUsable = ({ now }: { now: Date }): boolean =>
        this.state.usedAt === null && now < this.state.expiresAt;
}
