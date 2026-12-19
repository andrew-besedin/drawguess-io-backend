export type PlayerIdentity = {
    id: string;
    displayName: string;
    isGuest: boolean;
    userId: string | null;
};

export const buildUserPlayerId = (userId: string): string => `u:${userId}`;

export const buildGuestPlayerId = (guestId: string): string => `g:${guestId}`;
