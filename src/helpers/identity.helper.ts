import {
    ACCESS_TOKEN_COOKIE_NAME,
    GUEST_TOKEN_COOKIE_NAME,
    REFRESH_TOKEN_COOKIE_NAME,
} from '@/constants';
import { authTokenHelper } from '@/helpers/auth-token.helper';
import { guestTokenHelper } from '@/helpers/guest-token.helper';
import {
    PlayerIdentity,
    buildGuestPlayerId,
    buildUserPlayerId,
} from '@/types/player-identity';

class IdentityHelper {
    readCookie = (cookies: Record<string, unknown>, name: string): string | null => {
        const value = cookies[name];

        return typeof value === 'string' && value.length > 0 ? value : null;
    };

    readSessionCookies = (cookies: Record<string, unknown>) => ({
        accessToken: this.readCookie(cookies, ACCESS_TOKEN_COOKIE_NAME),
        refreshToken: this.readCookie(cookies, REFRESH_TOKEN_COOKIE_NAME),
        guestToken: this.readCookie(cookies, GUEST_TOKEN_COOKIE_NAME),
    });

    resolveUser = (accessToken: string | null): PlayerIdentity | null => {
        if (accessToken === null) {
            return null;
        }

        const verifyResult = authTokenHelper.verifyToken({ token: accessToken });

        if (!verifyResult.success) {
            return null;
        }

        const { id, displayName } = verifyResult.data;

        return {
            id: buildUserPlayerId(id),
            displayName,
            isGuest: false,
            userId: id,
        };
    };

    resolveGuest = (guestToken: string | null): PlayerIdentity | null => {
        if (guestToken === null) {
            return null;
        }

        const verifyResult = guestTokenHelper.verifyToken({ token: guestToken });

        if (!verifyResult.success) {
            return null;
        }

        const { guestId, displayName } = verifyResult.data;

        return {
            id: buildGuestPlayerId(guestId),
            displayName,
            isGuest: true,
            userId: null,
        };
    };

    resolvePlayer = (cookies: Record<string, unknown>): PlayerIdentity | null => {
        const { accessToken, guestToken } = this.readSessionCookies(cookies);

        return this.resolveUser(accessToken) ?? this.resolveGuest(guestToken);
    };
}

export const identityHelper = new IdentityHelper();
