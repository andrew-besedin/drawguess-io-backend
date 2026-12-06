export type AuthUserData = {
    id: string;
    email: string;
    displayName: string;
};

export type AuthSessionData = {
    accessToken: string;
    accessTokenExpiresAt: Date;
    refreshToken: string;
    refreshTokenExpiresAt: Date;
};

export type AuthUserWithSessionData = {
    user: AuthUserData;
    session: AuthSessionData;
};
