import { Room } from '@/entities/room.entity';
import { RoomEvent, RoomEventType, PlayerLeaveReason, TurnResult } from '@/entities/room-events';
import { DrawOperation, DrawOperationType } from '@/entities/draw-operation.value';
import { TurnPhase } from '@/entities/room-turn.entity';
import { IRoomPresenter } from '@/services/types/interfaces/presenters/room.presenter';
import { AppSocketIOServer } from '@/websockets/types/socket';
import { webSocketRooms } from '@/websockets/internals/rooms';
import { Presenters } from './types';

class RoomPresenter implements IRoomPresenter {
    private io: AppSocketIOServer | null = null;

    attach = (io: AppSocketIOServer): void => {
        this.io = io;
    };

    private emitToRoom = (room: Room, event: Presenters.ClientEvent, payload: unknown): void => {
        this.io?.to(webSocketRooms.getRoomGroupName(room.code)).emit(event, payload);
    };

    private emitToRoomExcept = (
        room: Room,
        exceptPlayerId: string,
        event: Presenters.ClientEvent,
        payload: unknown,
    ): void => {
        this.io
            ?.to(webSocketRooms.getRoomGroupName(room.code))
            .except(webSocketRooms.getPlayerGroupName(exceptPlayerId))
            .emit(event, payload);
    };

    private emitToPlayer = (
        playerId: string,
        event: Presenters.ClientEvent,
        payload: unknown,
    ): void => {
        this.io?.to(webSocketRooms.getPlayerGroupName(playerId)).emit(event, payload);
    };

    private mapDrawOperation = (
        operation: DrawOperation,
    ): Presenters.Responses.DrawOperationDTO => {
        if (operation.type === DrawOperationType.STROKE) {
            return {
                type: 'STROKE',
                tool: operation.tool,
                color: operation.color,
                size: operation.size,
                points: operation.points.map(([x, y]) => [x, y]),
            };
        }

        return {
            type: 'FILL',
            point: [operation.point[0], operation.point[1]],
            color: operation.color,
        };
    };

    private mapTurnResult = (result: TurnResult): Presenters.Responses.TurnResultDTO => ({
        turnId: result.turnId,
        drawerId: result.drawerId,
        word: result.word,
        reason: result.reason,
        points: result.points.map((entry) => ({ playerId: entry.playerId, points: entry.points })),
    });

    private mapSettings = (room: Room): Presenters.Responses.RoomSettingsDTO => ({
        maxPlayers: room.settings.maxPlayers,
        rounds: room.settings.rounds,
        drawTimeSeconds: room.settings.drawTimeSeconds,
        hintsEnabled: room.settings.hintsEnabled,
        categoryId: room.settings.categoryId,
    });

    private mapPlayers = (room: Room): Presenters.Responses.RoomPlayerDTO[] =>
        room.players.map((player) => ({
            id: player.id,
            displayName: player.displayName,
            isGuest: player.isGuest,
            isConnected: player.isConnected,
            score: room.game?.getPlayerStats(player.id).score ?? 0,
        }));

    private buildTurnSnapshot = (
        room: Room,
        playerId: string,
    ): Presenters.Responses.RoomTurnSnapshotDTO | null => {
        const { turn } = room;

        if (turn === null) {
            return null;
        }

        const isDrawer = turn.drawerId === playerId;
        const canSeeWord = isDrawer || turn.hasGuessed(playerId) || turn.phase === TurnPhase.ENDED;

        return {
            id: turn.id,
            drawerId: turn.drawerId,
            phase: turn.phase,
            deadline:
                turn.phase === TurnPhase.CHOOSING_WORD
                    ? turn.choosingDeadline
                    : turn.drawingDeadline,
            mask: turn.mask,
            word: canSeeWord ? turn.word : null,
            wordOptions:
                isDrawer && turn.phase === TurnPhase.CHOOSING_WORD ? turn.wordOptions : null,
            guessedPlayerIds: turn.guessedPlayerIds,
            drawOperations: turn.drawOperations.map(this.mapDrawOperation),
        };
    };

    sendSnapshot = (room: Room, playerId: string): void => {
        const { game } = room;

        const snapshot: Presenters.Responses.RoomStateDTO = {
            code: room.code,
            myPlayerId: playerId,
            hostId: room.hostId,
            state: room.roomState,
            settings: this.mapSettings(room),
            players: this.mapPlayers(room),
            game: game === null ? null : { round: game.round, roundsTotal: game.roundsTotal },
            turn: this.buildTurnSnapshot(room, playerId),
            lastTurnResult:
                room.lastTurnResult === null ? null : this.mapTurnResult(room.lastTurnResult),
            gameResults:
                room.gameResults?.map((result) => ({
                    playerId: result.playerId,
                    displayName: result.displayName,
                    isGuest: result.isGuest,
                    place: result.place,
                    score: result.score,
                    wordsGuessed: result.wordsGuessed,
                    wordsDrawn: result.wordsDrawn,
                })) ?? null,
            resultsUntil: room.resultsUntil,
            serverNow: Date.now(),
        };

        this.emitToPlayer(playerId, Presenters.ClientEvent.ROOM_STATE, snapshot);
    };

    publish = (room: Room, events: RoomEvent[]): void => {
        events.forEach((event) => this.publishEvent(room, event));
    };

    private publishEvent = (room: Room, event: RoomEvent): void => {
        const { ClientEvent } = Presenters;

        switch (event.type) {
            case RoomEventType.PLAYER_JOINED: {
                const player = this.mapPlayers(room).find(({ id }) => id === event.playerId);

                if (player !== undefined) {
                    this.emitToRoom(room, ClientEvent.ROOM_PLAYER_JOINED, { player });
                }
                return;
            }

            case RoomEventType.PLAYER_RECONNECTED:
            case RoomEventType.PLAYER_DISCONNECTED:
                this.emitToRoom(room, ClientEvent.ROOM_PLAYER_CONNECTION, {
                    playerId: event.playerId,
                    isConnected: event.type === RoomEventType.PLAYER_RECONNECTED,
                });
                return;

            case RoomEventType.PLAYER_LEFT:
                if (event.reason === PlayerLeaveReason.KICKED) {
                    this.emitToPlayer(event.playerId, ClientEvent.ROOM_KICKED, {
                        code: room.code,
                    });
                }

                this.io
                    ?.in(webSocketRooms.getPlayerGroupName(event.playerId))
                    .socketsLeave(webSocketRooms.getRoomGroupName(room.code));

                this.emitToRoom(room, ClientEvent.ROOM_PLAYER_LEFT, {
                    playerId: event.playerId,
                    reason: event.reason,
                });
                return;

            case RoomEventType.HOST_CHANGED:
                this.emitToRoom(room, ClientEvent.ROOM_HOST_CHANGED, { hostId: event.hostId });
                return;

            case RoomEventType.SETTINGS_UPDATED:
                this.emitToRoom(room, ClientEvent.ROOM_SETTINGS_UPDATED, {
                    settings: this.mapSettings(room),
                });
                return;

            case RoomEventType.GAME_STARTED:
                this.emitToRoom(room, ClientEvent.GAME_STARTED, {
                    roundsTotal: event.roundsTotal,
                });
                return;

            case RoomEventType.TURN_CHOOSING_STARTED:
                this.emitToRoom(room, ClientEvent.TURN_CHOOSING_WORD, {
                    turnId: event.turnId,
                    round: event.round,
                    drawerId: event.drawerId,
                    deadline: event.deadline,
                    serverNow: Date.now(),
                });
                this.emitToPlayer(event.drawerId, ClientEvent.TURN_WORD_OPTIONS, {
                    turnId: event.turnId,
                    wordOptions: event.wordOptions,
                });
                return;

            case RoomEventType.TURN_DRAWING_STARTED: {
                const payload = {
                    turnId: event.turnId,
                    drawerId: event.drawerId,
                    mask: event.mask,
                    deadline: event.deadline,
                    serverNow: Date.now(),
                };

                this.emitToRoomExcept(room, event.drawerId, ClientEvent.TURN_STARTED, {
                    ...payload,
                    word: null,
                });
                this.emitToPlayer(event.drawerId, ClientEvent.TURN_STARTED, {
                    ...payload,
                    word: event.word,
                });
                return;
            }

            case RoomEventType.HINT_REVEALED:
                this.emitToRoom(room, ClientEvent.TURN_HINT, {
                    turnId: event.turnId,
                    mask: event.mask,
                });
                return;

            case RoomEventType.PLAYER_GUESSED:
                this.emitToRoom(room, ClientEvent.TURN_PLAYER_GUESSED, {
                    turnId: event.turnId,
                    playerId: event.playerId,
                    points: event.points,
                });
                this.emitToPlayer(event.playerId, ClientEvent.TURN_WORD_REVEALED, {
                    turnId: event.turnId,
                    word: event.word,
                });
                return;

            case RoomEventType.CLOSE_GUESS:
                this.emitToPlayer(event.playerId, ClientEvent.TURN_CLOSE_GUESS, {
                    turnId: event.turnId,
                });
                return;

            case RoomEventType.CHAT_MESSAGE:
                this.emitToRoom(room, ClientEvent.CHAT_MESSAGE, {
                    id: event.messageId,
                    playerId: event.playerId,
                    displayName: room.getPlayer(event.playerId)?.displayName ?? '',
                    text: event.text,
                    sentAt: event.sentAt,
                });
                return;

            case RoomEventType.STROKE_STARTED:
                this.emitToRoomExcept(
                    room,
                    event.drawerId,
                    ClientEvent.DRAW_STROKE_START,
                    this.mapDrawOperation(event.stroke),
                );
                return;

            case RoomEventType.STROKE_POINTS_ADDED:
                this.emitToRoomExcept(room, event.drawerId, ClientEvent.DRAW_STROKE_POINTS, {
                    points: event.points.map(([x, y]) => [x, y]),
                });
                return;

            case RoomEventType.STROKE_ENDED:
                this.emitToRoomExcept(room, event.drawerId, ClientEvent.DRAW_STROKE_END, {});
                return;

            case RoomEventType.FILL_ADDED:
                this.emitToRoomExcept(
                    room,
                    event.drawerId,
                    ClientEvent.DRAW_FILL,
                    this.mapDrawOperation(event.fill),
                );
                return;

            case RoomEventType.OPERATION_UNDONE:
                this.emitToRoomExcept(room, event.drawerId, ClientEvent.DRAW_UNDO, {});
                return;

            case RoomEventType.CANVAS_CLEARED:
                this.emitToRoomExcept(room, event.drawerId, ClientEvent.DRAW_CLEAR, {});
                return;

            case RoomEventType.TURN_ENDED:
                this.emitToRoom(room, ClientEvent.TURN_ENDED, {
                    ...this.mapTurnResult(event.result),
                    players: this.mapPlayers(room),
                    resultsUntil: event.resultsUntil,
                    serverNow: Date.now(),
                });
                return;

            case RoomEventType.GAME_FINISHED:
                this.emitToRoom(room, ClientEvent.GAME_FINISHED, {
                    results: event.results.map((result) => ({
                        playerId: result.playerId,
                        displayName: result.displayName,
                        isGuest: result.isGuest,
                        place: result.place,
                        score: result.score,
                        wordsGuessed: result.wordsGuessed,
                        wordsDrawn: result.wordsDrawn,
                    })),
                    resultsUntil: event.resultsUntil,
                    serverNow: Date.now(),
                });
                return;

            case RoomEventType.GAME_ABORTED:
                this.emitToRoom(room, ClientEvent.GAME_ABORTED, {});
                return;

            case RoomEventType.RETURNED_TO_WAITING:
                this.emitToRoom(room, ClientEvent.ROOM_WAITING, {});
                break;

            default:
                break;
        }
    };
}

export const roomPresenter = new RoomPresenter();
