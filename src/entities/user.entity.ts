export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 20;
export const DISPLAY_NAME_PATTERN = /^[\p{L}\p{N}_.-]+(?: [\p{L}\p{N}_.-]+)*$/u;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export const EMAIL_MAX_LENGTH = 254;

type UserState = {
    id: string;
    email: string;
    displayName: string;
    passwordHash: string | null;
    googleId: string | null;
    emailVerifiedAt: Date | null;
    createdAt: Date;
};

export class User {
    private state: UserState;

    constructor(params: {
        id: string;
        email: string;
        displayName: string;
        passwordHash: string | null;
        googleId: string | null;
        emailVerifiedAt: Date | null;
        createdAt: Date;
    }) {
        this.state = {
            ...params,
        };
    }

    get id(): string {
        return this.state.id;
    }

    get email(): string {
        return this.state.email;
    }

    get displayName(): string {
        return this.state.displayName;
    }

    get passwordHash(): string | null {
        return this.state.passwordHash;
    }

    get googleId(): string | null {
        return this.state.googleId;
    }

    get emailVerifiedAt(): Date | null {
        return this.state.emailVerifiedAt;
    }

    get createdAt(): Date {
        return this.state.createdAt;
    }

    get isEmailVerified(): boolean {
        return this.state.emailVerifiedAt !== null;
    }
}
