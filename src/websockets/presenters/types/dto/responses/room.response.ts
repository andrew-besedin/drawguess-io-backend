export type RoomPlayerDTO = {
    id: string;
    displayName: string;
    isGuest: boolean;
    isConnected: boolean;
    score: number;
};

export type RoomSettingsDTO = {
    maxPlayers: number;
    rounds: number;
    drawTimeSeconds: number;
    hintsEnabled: boolean;
    categoryId: number;
};

export type DrawPointDTO = [number, number];

export type StrokeOperationDTO = {
    type: 'STROKE';
    tool: 'BRUSH' | 'ERASER';
    color: string;
    size: number;
    points: DrawPointDTO[];
};

export type FillOperationDTO = {
    type: 'FILL';
    point: DrawPointDTO;
    color: string;
};

export type DrawOperationDTO = StrokeOperationDTO | FillOperationDTO;

export type TurnPointsDTO = {
    playerId: string;
    points: number;
};

export type TurnResultDTO = {
    turnId: number;
    drawerId: string;
    word: string | null;
    reason: 'ALL_GUESSED' | 'TIME_UP' | 'DRAWER_LEFT';
    points: TurnPointsDTO[];
};

export type GameResultDTO = {
    playerId: string;
    displayName: string;
    isGuest: boolean;
    place: number;
    score: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export type RoomTurnSnapshotDTO = {
    id: number;
    drawerId: string;
    phase: 'CHOOSING_WORD' | 'DRAWING' | 'ENDED';
    deadline: number | null;
    mask: string | null;
    word: string | null;
    wordOptions: string[] | null;
    guessedPlayerIds: string[];
    drawOperations: DrawOperationDTO[];
};

export type RoomStateDTO = {
    code: string;
    myPlayerId: string;
    hostId: string;
    state: 'WAITING' | 'CHOOSING_WORD' | 'DRAWING' | 'TURN_RESULTS' | 'GAME_RESULTS';
    settings: RoomSettingsDTO;
    players: RoomPlayerDTO[];
    game: { round: number; roundsTotal: number } | null;
    turn: RoomTurnSnapshotDTO | null;
    lastTurnResult: TurnResultDTO | null;
    gameResults: GameResultDTO[] | null;
    resultsUntil: number | null;
    serverNow: number;
};
