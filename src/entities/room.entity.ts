import { AnswerVerdict, checkAnswer } from './answer-checker.domain-service';
import {
    DrawOperationType,
    DrawPoint,
    DrawTool,
    MAX_POINTS_PER_TURN,
    arePointsValid,
    isBrushSize,
    isPointOnCanvas,
    normalizePaletteColor,
} from './draw-operation.value';
import { calculateHintTimes, calculateHintsCount, pickHintPosition } from './hints.domain-service';
import { RoomErrorCode, RoomResult } from './room-errors';
import {
    GameResultEntry,
    PlayerLeaveReason,
    RoomEvent,
    RoomEventType,
    TurnEndReason,
    TurnPlayerPoints,
    TurnResult,
} from './room-events';
import { RoomGame } from './room-game.entity';
import { RoomPlayer } from './room-player.entity';
import { RoomSettings } from './room-settings.value';
import { RoomTurn, TurnPhase } from './room-turn.entity';
import { calculateDrawerScore, calculateGuesserScore } from './scoring.domain-service';
import { buildWordMask } from './word-mask.value';

export enum RoomState {
    WAITING = 'WAITING',
    CHOOSING_WORD = 'CHOOSING_WORD',
    DRAWING = 'DRAWING',
    TURN_RESULTS = 'TURN_RESULTS',
    GAME_RESULTS = 'GAME_RESULTS',
}

export const ROOM_TIMINGS = {
    CHOOSE_WORD_MS: 15 * 1000,
    TURN_RESULTS_MS: 5 * 1000,
    GAME_RESULTS_MS: 10 * 1000,
} as const;

export const WORD_OPTIONS_COUNT = 3;
export const CHAT_MESSAGE_MAX_LENGTH = 100;
export const ERASER_COLOR = '#FFFFFF';

const GAME_IN_PROGRESS_STATES: readonly RoomState[] = [
    RoomState.CHOOSING_WORD,
    RoomState.DRAWING,
    RoomState.TURN_RESULTS,
];

export type RoomPlayerParams = {
    id: string;
    displayName: string;
    isGuest: boolean;
    userId: string | null;
};

type RoomStateData = {
    code: string;
    createdAt: number;
    hostId: string;
    settings: RoomSettings;
    players: Map<string, RoomPlayer>;
    kickedPlayerIds: Set<string>;
    roomState: RoomState;
    game: RoomGame | null;
    turn: RoomTurn | null;
    turnSequence: number;
    messageSequence: number;
    lastTurnResult: TurnResult | null;
    gameResults: GameResultEntry[] | null;
    resultsUntil: number | null;
};

const success = <T>(data: T): RoomResult<T> => ({ success: true, data });
const failure = <T>(errorCode: RoomErrorCode): RoomResult<T> => ({
    success: false,
    data: errorCode,
});

export class Room {
    private state: RoomStateData;

    private events: RoomEvent[] = [];

    private readonly random: () => number;

    private constructor(state: RoomStateData, random: () => number) {
        this.state = state;
        this.random = random;
    }

    static create = ({
        code,
        hostId,
        settings,
        now,
        random = Math.random,
    }: {
        code: string;
        hostId: string;
        settings: RoomSettings;
        now: number;
        random?: () => number;
    }): Room =>
        new Room(
            {
                code,
                createdAt: now,
                hostId,
                settings,
                players: new Map(),
                kickedPlayerIds: new Set(),
                roomState: RoomState.WAITING,
                game: null,
                turn: null,
                turnSequence: 0,
                messageSequence: 0,
                lastTurnResult: null,
                gameResults: null,
                resultsUntil: null,
            },
            random,
        );

    get code(): string {
        return this.state.code;
    }

    get createdAt(): number {
        return this.state.createdAt;
    }

    get hostId(): string {
        return this.state.hostId;
    }

    get settings(): RoomSettings {
        return this.state.settings;
    }

    get roomState(): RoomState {
        return this.state.roomState;
    }

    get players(): RoomPlayer[] {
        return [...this.state.players.values()];
    }

    get game(): RoomGame | null {
        return this.state.game;
    }

    get turn(): RoomTurn | null {
        return this.state.turn;
    }

    get lastTurnResult(): TurnResult | null {
        return this.state.lastTurnResult;
    }

    get gameResults(): GameResultEntry[] | null {
        return this.state.gameResults;
    }

    get resultsUntil(): number | null {
        return this.state.resultsUntil;
    }

    get hasConnectedPlayers(): boolean {
        return this.players.some((player) => player.isConnected);
    }

    getPlayer = (playerId: string): RoomPlayer | null => this.state.players.get(playerId) ?? null;

    pullEvents = (): RoomEvent[] => {
        const { events } = this;
        this.events = [];

        return events;
    };

    private emit = (event: RoomEvent): void => {
        this.events.push(event);
    };

    private get isGameInProgress(): boolean {
        return GAME_IN_PROGRESS_STATES.includes(this.state.roomState);
    }

    join = ({
        player,
        now,
    }: {
        player: RoomPlayerParams;
        now: number;
    }): RoomResult<{ isRejoin: boolean }> => {
        const existingPlayer = this.state.players.get(player.id);

        if (existingPlayer !== undefined) {
            if (!existingPlayer.isConnected) {
                existingPlayer.markConnected();
                this.emit({ type: RoomEventType.PLAYER_RECONNECTED, playerId: player.id });
            }

            return success({ isRejoin: true });
        }

        if (this.state.kickedPlayerIds.has(player.id)) {
            return failure(RoomErrorCode.KICKED_FROM_ROOM);
        }

        if (this.state.players.size >= this.state.settings.maxPlayers) {
            return failure(RoomErrorCode.ROOM_FULL);
        }

        this.state.players.set(player.id, new RoomPlayer({ ...player, joinedAt: now }));
        this.emit({ type: RoomEventType.PLAYER_JOINED, playerId: player.id });

        if (!this.state.players.has(this.state.hostId)) {
            this.state.hostId = player.id;
            this.emit({ type: RoomEventType.HOST_CHANGED, hostId: player.id });
        }

        return success({ isRejoin: false });
    };

    markDisconnected = ({ playerId, now }: { playerId: string; now: number }): RoomResult => {
        const player = this.state.players.get(playerId);

        if (player === undefined) {
            return failure(RoomErrorCode.PLAYER_NOT_IN_ROOM);
        }

        if (player.isConnected) {
            player.markDisconnected({ now });
            this.emit({ type: RoomEventType.PLAYER_DISCONNECTED, playerId });
        }

        return success(null);
    };

    removeIfStillDisconnected = ({ playerId, now }: { playerId: string; now: number }): void => {
        const player = this.state.players.get(playerId);

        if (player !== undefined && !player.isConnected) {
            this.removePlayer({ playerId, reason: PlayerLeaveReason.DISCONNECTED, now });
        }
    };

    leave = ({ playerId, now }: { playerId: string; now: number }): RoomResult => {
        if (!this.state.players.has(playerId)) {
            return failure(RoomErrorCode.PLAYER_NOT_IN_ROOM);
        }

        this.removePlayer({ playerId, reason: PlayerLeaveReason.LEFT, now });

        return success(null);
    };

    kick = ({
        byPlayerId,
        targetPlayerId,
        now,
    }: {
        byPlayerId: string;
        targetPlayerId: string;
        now: number;
    }): RoomResult => {
        if (this.state.hostId !== byPlayerId) {
            return failure(RoomErrorCode.NOT_HOST);
        }

        if (byPlayerId === targetPlayerId) {
            return failure(RoomErrorCode.CANNOT_KICK_SELF);
        }

        if (!this.state.players.has(targetPlayerId)) {
            return failure(RoomErrorCode.PLAYER_NOT_IN_ROOM);
        }

        this.state.kickedPlayerIds.add(targetPlayerId);
        this.removePlayer({ playerId: targetPlayerId, reason: PlayerLeaveReason.KICKED, now });

        return success(null);
    };

    private removePlayer = ({
        playerId,
        reason,
        now,
    }: {
        playerId: string;
        reason: PlayerLeaveReason;
        now: number;
    }): void => {
        this.state.players.delete(playerId);
        this.emit({ type: RoomEventType.PLAYER_LEFT, playerId, reason });

        if (this.state.players.size === 0) {
            this.resetToWaiting();
            this.emit({ type: RoomEventType.ROOM_EMPTIED });
            return;
        }

        if (this.state.hostId === playerId) {
            const [nextHostId] = this.state.players.keys();
            this.state.hostId = nextHostId;
            this.emit({ type: RoomEventType.HOST_CHANGED, hostId: nextHostId });
        }

        if (!this.isGameInProgress) {
            return;
        }

        if (this.state.players.size < 2) {
            this.abortGame();
            return;
        }

        const { turn } = this.state;

        const isDrawerLeavingActiveTurn =
            turn !== null &&
            turn.drawerId === playerId &&
            (this.state.roomState === RoomState.CHOOSING_WORD ||
                this.state.roomState === RoomState.DRAWING);

        if (isDrawerLeavingActiveTurn) {
            this.endTurn({ now, reason: TurnEndReason.DRAWER_LEFT });
            return;
        }

        if (this.state.roomState === RoomState.DRAWING && this.haveAllGuessersGuessed()) {
            this.endTurn({ now, reason: TurnEndReason.ALL_GUESSED });
        }
    };

    updateSettings = ({
        byPlayerId,
        settings,
    }: {
        byPlayerId: string;
        settings: RoomSettings;
    }): RoomResult => {
        if (this.state.hostId !== byPlayerId) {
            return failure(RoomErrorCode.NOT_HOST);
        }

        if (this.state.roomState !== RoomState.WAITING) {
            return failure(RoomErrorCode.INVALID_ROOM_STATE);
        }

        if (settings.maxPlayers < this.state.players.size) {
            return failure(RoomErrorCode.INVALID_SETTINGS);
        }

        this.state.settings = settings;
        this.emit({ type: RoomEventType.SETTINGS_UPDATED });

        return success(null);
    };

    startGame = ({
        byPlayerId,
        gameId,
        wordOptions,
        now,
    }: {
        byPlayerId: string;
        gameId: string;
        wordOptions: string[];
        now: number;
    }): RoomResult => {
        if (this.state.hostId !== byPlayerId) {
            return failure(RoomErrorCode.NOT_HOST);
        }

        if (this.state.roomState !== RoomState.WAITING) {
            return failure(RoomErrorCode.INVALID_ROOM_STATE);
        }

        if (this.state.players.size < 2) {
            return failure(RoomErrorCode.NOT_ENOUGH_PLAYERS);
        }

        if (wordOptions.length === 0) {
            return failure(RoomErrorCode.NOT_ENOUGH_WORDS);
        }

        this.state.game = new RoomGame({
            id: gameId,
            categoryId: this.state.settings.categoryId,
            roundsTotal: this.state.settings.rounds,
            startedAt: now,
        });
        this.state.lastTurnResult = null;
        this.state.gameResults = null;

        this.emit({
            type: RoomEventType.GAME_STARTED,
            gameId,
            roundsTotal: this.state.settings.rounds,
        });

        this.startNextTurn({ now, wordOptions });

        return success(null);
    };

    private startNextTurn = ({
        now,
        wordOptions,
    }: {
        now: number;
        wordOptions: string[];
    }): void => {
        const { game } = this.state;

        if (game === null) {
            return;
        }

        let drawerId: string | null = null;

        while (drawerId === null) {
            if (!game.hasQueuedDrawers()) {
                if (game.round >= game.roundsTotal) {
                    this.finishGame({ now });
                    return;
                }

                game.startNextRound({ playerIds: [...this.state.players.keys()] });
            }

            const candidateId = game.takeNextDrawerId();

            if (candidateId !== null && this.state.players.has(candidateId)) {
                drawerId = candidateId;
            }
        }

        if (wordOptions.length === 0) {
            this.abortGame();
            return;
        }

        this.state.turnSequence += 1;

        const turn = new RoomTurn({
            id: this.state.turnSequence,
            drawerId,
            wordOptions,
            choosingDeadline: now + ROOM_TIMINGS.CHOOSE_WORD_MS,
        });

        this.state.turn = turn;
        this.state.roomState = RoomState.CHOOSING_WORD;
        this.state.lastTurnResult = null;
        this.state.resultsUntil = null;

        this.emit({
            type: RoomEventType.TURN_CHOOSING_STARTED,
            turnId: turn.id,
            round: game.round,
            drawerId,
            wordOptions: turn.wordOptions,
            deadline: turn.choosingDeadline,
        });
    };

    chooseWord = ({
        playerId,
        word,
        now,
    }: {
        playerId: string;
        word: string;
        now: number;
    }): RoomResult => {
        const { turn } = this.state;

        if (this.state.roomState !== RoomState.CHOOSING_WORD || turn === null) {
            return failure(RoomErrorCode.INVALID_ROOM_STATE);
        }

        if (turn.drawerId !== playerId) {
            return failure(RoomErrorCode.NOT_DRAWER);
        }

        if (!turn.wordOptions.includes(word)) {
            return failure(RoomErrorCode.INVALID_WORD_CHOICE);
        }

        this.beginDrawing({ turn, word, now });

        return success(null);
    };

    autoChooseWord = ({ turnId, now }: { turnId: number; now: number }): void => {
        const { turn } = this.state;

        if (
            this.state.roomState !== RoomState.CHOOSING_WORD ||
            turn === null ||
            turn.id !== turnId
        ) {
            return;
        }

        const { wordOptions } = turn;
        const word = wordOptions[Math.floor(this.random() * wordOptions.length)];

        this.beginDrawing({ turn, word, now });
    };

    private beginDrawing = ({ turn, word, now }: { turn: RoomTurn; word: string; now: number }) => {
        const { drawTimeMs, hintsEnabled } = this.state.settings;

        this.state.game?.markWordUsed(word);

        const hintTimes = hintsEnabled
            ? calculateHintTimes({
                  drawingStartedAt: now,
                  drawTimeMs,
                  hintsCount: calculateHintsCount(word),
              })
            : [];

        turn.startDrawing({ word, now, drawTimeMs, hintTimes });
        this.state.roomState = RoomState.DRAWING;

        this.emit({
            type: RoomEventType.TURN_DRAWING_STARTED,
            turnId: turn.id,
            drawerId: turn.drawerId,
            word,
            mask: buildWordMask(word, new Set()),
            deadline: now + drawTimeMs,
            hintTimes,
        });
    };

    revealHint = ({ turnId }: { turnId: number }): void => {
        const { turn } = this.state;

        if (
            this.state.roomState !== RoomState.DRAWING ||
            turn === null ||
            turn.id !== turnId ||
            turn.word === null ||
            !turn.hasPendingHint()
        ) {
            return;
        }

        const position = pickHintPosition({
            word: turn.word,
            revealedPositions: turn.revealedPositions,
            random: this.random,
        });

        if (position === null) {
            turn.skipHint();
            return;
        }

        turn.revealPosition(position);

        this.emit({
            type: RoomEventType.HINT_REVEALED,
            turnId: turn.id,
            mask: buildWordMask(turn.word, turn.revealedPositions),
        });
    };

    endTurnByTimeout = ({ turnId, now }: { turnId: number; now: number }): void => {
        const { turn } = this.state;

        if (this.state.roomState !== RoomState.DRAWING || turn === null || turn.id !== turnId) {
            return;
        }

        this.endTurn({ now, reason: TurnEndReason.TIME_UP });
    };

    private haveAllGuessersGuessed = (): boolean => {
        const { turn } = this.state;

        if (turn === null) {
            return false;
        }

        const guesserIds = [...this.state.players.keys()].filter(
            (playerId) => playerId !== turn.drawerId,
        );

        return guesserIds.length > 0 && guesserIds.every((playerId) => turn.hasGuessed(playerId));
    };

    private endTurn = ({ now, reason }: { now: number; reason: TurnEndReason }): void => {
        const { turn, game } = this.state;

        if (turn === null || game === null || turn.phase === TurnPhase.ENDED) {
            return;
        }

        turn.end();

        const points: TurnPlayerPoints[] = [...turn.guessedPoints.entries()]
            .filter(([playerId]) => this.state.players.has(playerId))
            .map(([playerId, guessedPoints]) => ({ playerId, points: guessedPoints }));

        if (this.state.players.has(turn.drawerId) && turn.word !== null) {
            const guessedCount = turn.guessedPlayerIds.filter((playerId) =>
                this.state.players.has(playerId),
            ).length;

            const drawerPoints = calculateDrawerScore({
                guessedCount,
                guessersCount: this.state.players.size - 1,
            });

            game.addScore(turn.drawerId, drawerPoints);

            if (guessedCount > 0) {
                game.incrementWordsDrawn(turn.drawerId);
            }

            points.push({ playerId: turn.drawerId, points: drawerPoints });
        }

        const result: TurnResult = {
            turnId: turn.id,
            drawerId: turn.drawerId,
            word: turn.word,
            reason,
            points,
        };

        const resultsUntil = now + ROOM_TIMINGS.TURN_RESULTS_MS;

        this.state.roomState = RoomState.TURN_RESULTS;
        this.state.lastTurnResult = result;
        this.state.resultsUntil = resultsUntil;

        this.emit({ type: RoomEventType.TURN_ENDED, result, resultsUntil });
    };

    continueAfterTurnResults = ({
        turnId,
        wordOptions,
        now,
    }: {
        turnId: number;
        wordOptions: string[];
        now: number;
    }): void => {
        if (this.state.roomState !== RoomState.TURN_RESULTS || this.state.turn?.id !== turnId) {
            return;
        }

        this.startNextTurn({ now, wordOptions });
    };

    private finishGame = ({ now }: { now: number }): void => {
        const { game } = this.state;

        if (game === null) {
            return;
        }

        const rankedPlayers = this.players
            .map((player) => ({ player, stats: game.getPlayerStats(player.id) }))
            .sort((first, second) => second.stats.score - first.stats.score);

        const results = rankedPlayers.reduce<GameResultEntry[]>((entries, { player, stats }) => {
            const previousEntry = entries[entries.length - 1];

            const place =
                previousEntry !== undefined && previousEntry.score === stats.score
                    ? previousEntry.place
                    : entries.length + 1;

            entries.push({
                playerId: player.id,
                displayName: player.displayName,
                isGuest: player.isGuest,
                userId: player.userId,
                place,
                score: stats.score,
                wordsGuessed: stats.wordsGuessed,
                wordsDrawn: stats.wordsDrawn,
            });

            return entries;
        }, []);

        const resultsUntil = now + ROOM_TIMINGS.GAME_RESULTS_MS;

        this.state.roomState = RoomState.GAME_RESULTS;
        this.state.turn = null;
        this.state.gameResults = results;
        this.state.resultsUntil = resultsUntil;

        this.emit({
            type: RoomEventType.GAME_FINISHED,
            gameId: game.id,
            categoryId: game.categoryId,
            roundsTotal: game.roundsTotal,
            startedAt: game.startedAt,
            finishedAt: now,
            results,
            resultsUntil,
        });
    };

    finishGameResults = ({ gameId }: { gameId: string }): void => {
        if (this.state.roomState !== RoomState.GAME_RESULTS || this.state.game?.id !== gameId) {
            return;
        }

        this.resetToWaiting();
        this.emit({ type: RoomEventType.RETURNED_TO_WAITING });
    };

    private abortGame = (): void => {
        this.resetToWaiting();
        this.emit({ type: RoomEventType.GAME_ABORTED });
    };

    private resetToWaiting = (): void => {
        this.state.roomState = RoomState.WAITING;
        this.state.game = null;
        this.state.turn = null;
        this.state.lastTurnResult = null;
        this.state.gameResults = null;
        this.state.resultsUntil = null;
    };

    sendChatMessage = ({
        playerId,
        text,
        now,
    }: {
        playerId: string;
        text: string;
        now: number;
    }): RoomResult<{ verdict: AnswerVerdict | null }> => {
        if (!this.state.players.has(playerId)) {
            return failure(RoomErrorCode.PLAYER_NOT_IN_ROOM);
        }

        const trimmedText = text.trim();

        if (trimmedText.length === 0 || trimmedText.length > CHAT_MESSAGE_MAX_LENGTH) {
            return failure(RoomErrorCode.INVALID_CHAT_MESSAGE);
        }

        const { turn, game } = this.state;

        if (
            this.state.roomState === RoomState.DRAWING &&
            turn !== null &&
            game !== null &&
            turn.word !== null
        ) {
            if (turn.drawerId === playerId || turn.hasGuessed(playerId)) {
                return failure(RoomErrorCode.CHAT_FORBIDDEN);
            }

            const verdict = checkAnswer({ answer: trimmedText, word: turn.word });

            if (verdict === AnswerVerdict.CORRECT) {
                const points = calculateGuesserScore({
                    remainingMs: (turn.drawingDeadline ?? now) - now,
                    drawTimeMs: this.state.settings.drawTimeMs,
                });

                turn.registerGuess(playerId, points);
                game.addScore(playerId, points);
                game.incrementWordsGuessed(playerId);

                this.emit({
                    type: RoomEventType.PLAYER_GUESSED,
                    turnId: turn.id,
                    playerId,
                    points,
                    word: turn.word,
                });

                if (this.haveAllGuessersGuessed()) {
                    this.endTurn({ now, reason: TurnEndReason.ALL_GUESSED });
                }

                return success({ verdict });
            }

            this.emitChatMessage({ playerId, text: trimmedText, now });

            if (verdict === AnswerVerdict.CLOSE) {
                this.emit({ type: RoomEventType.CLOSE_GUESS, turnId: turn.id, playerId });
            }

            return success({ verdict });
        }

        this.emitChatMessage({ playerId, text: trimmedText, now });

        return success({ verdict: null });
    };

    private emitChatMessage = ({
        playerId,
        text,
        now,
    }: {
        playerId: string;
        text: string;
        now: number;
    }): void => {
        this.state.messageSequence += 1;

        this.emit({
            type: RoomEventType.CHAT_MESSAGE,
            messageId: this.state.messageSequence,
            playerId,
            text,
            sentAt: now,
        });
    };

    private getDrawerTurn = (playerId: string): RoomResult<RoomTurn> => {
        const { turn } = this.state;

        if (this.state.roomState !== RoomState.DRAWING || turn === null) {
            return failure(RoomErrorCode.INVALID_ROOM_STATE);
        }

        if (turn.drawerId !== playerId) {
            return failure(RoomErrorCode.NOT_DRAWER);
        }

        return success(turn);
    };

    startStroke = ({
        playerId,
        tool,
        color,
        size,
        points,
    }: {
        playerId: string;
        tool: DrawTool;
        color: string;
        size: number;
        points: DrawPoint[];
    }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        const turn = drawerTurnResult.data;
        const paletteColor = tool === DrawTool.ERASER ? ERASER_COLOR : normalizePaletteColor(color);

        if (paletteColor === null || !isBrushSize(size) || !arePointsValid(points)) {
            return failure(RoomErrorCode.INVALID_DRAW_OPERATION);
        }

        if (turn.pointsCount + points.length > MAX_POINTS_PER_TURN) {
            return failure(RoomErrorCode.DRAWING_LIMIT_REACHED);
        }

        const stroke = {
            type: DrawOperationType.STROKE as const,
            tool,
            color: paletteColor,
            size,
            points,
        };

        turn.openNewStroke(stroke);
        this.emit({ type: RoomEventType.STROKE_STARTED, drawerId: playerId, stroke });

        return success(null);
    };

    addStrokePoints = ({
        playerId,
        points,
    }: {
        playerId: string;
        points: DrawPoint[];
    }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        const turn = drawerTurnResult.data;

        if (turn.openStroke === null || !arePointsValid(points)) {
            return failure(RoomErrorCode.INVALID_DRAW_OPERATION);
        }

        if (turn.pointsCount + points.length > MAX_POINTS_PER_TURN) {
            return failure(RoomErrorCode.DRAWING_LIMIT_REACHED);
        }

        turn.appendToOpenStroke(points);
        this.emit({ type: RoomEventType.STROKE_POINTS_ADDED, drawerId: playerId, points });

        return success(null);
    };

    endStroke = ({ playerId }: { playerId: string }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        if (!drawerTurnResult.data.closeOpenStroke()) {
            return failure(RoomErrorCode.INVALID_DRAW_OPERATION);
        }

        this.emit({ type: RoomEventType.STROKE_ENDED, drawerId: playerId });

        return success(null);
    };

    fill = ({
        playerId,
        point,
        color,
    }: {
        playerId: string;
        point: DrawPoint;
        color: string;
    }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        const turn = drawerTurnResult.data;
        const paletteColor = normalizePaletteColor(color);

        if (paletteColor === null || !isPointOnCanvas(point)) {
            return failure(RoomErrorCode.INVALID_DRAW_OPERATION);
        }

        if (turn.pointsCount + 1 > MAX_POINTS_PER_TURN) {
            return failure(RoomErrorCode.DRAWING_LIMIT_REACHED);
        }

        const fillOperation = { type: DrawOperationType.FILL as const, point, color: paletteColor };

        turn.addFill(fillOperation);
        this.emit({ type: RoomEventType.FILL_ADDED, drawerId: playerId, fill: fillOperation });

        return success(null);
    };

    undo = ({ playerId }: { playerId: string }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        if (drawerTurnResult.data.undoLastOperation()) {
            this.emit({ type: RoomEventType.OPERATION_UNDONE, drawerId: playerId });
        }

        return success(null);
    };

    clear = ({ playerId }: { playerId: string }): RoomResult => {
        const drawerTurnResult = this.getDrawerTurn(playerId);

        if (!drawerTurnResult.success) {
            return drawerTurnResult;
        }

        drawerTurnResult.data.clearOperations();
        this.emit({ type: RoomEventType.CANVAS_CLEARED, drawerId: playerId });

        return success(null);
    };
}
