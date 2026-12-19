import { PlayerIdentity } from './player-identity';

export type UserData = {
    id: string;
    displayName: string;
};

export type AuthenticatedLocals = {
    user: UserData;
};

export type PlayerLocals = {
    player: PlayerIdentity;
};
