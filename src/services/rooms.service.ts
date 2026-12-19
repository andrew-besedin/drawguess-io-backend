import crypto from 'node:crypto';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { z } from 'zod';

import { inMemoryRoomRepository } from '@/database/repositories/in-memory-room.repository';
import { roomTimersHelper } from '@/helpers/room-timers.helper';
import { roomPresenter } from '@/websockets/presenters/room.presenter';
import { categoriesService } from '@/services/categories.service';
import { statsService } from '@/services/stats.service';
import { Services } from '@/services/types';
import { IRoomRepository } from '@/services/types/interfaces/repositories/room.repository';
import { IRoomTimers } from '@/services/types/interfaces/helpers/room-timers';
import { IRoomPresenter } from '@/services/types/interfaces/presenters/room.presenter';
import { Room, RoomState, WORD_OPTIONS_COUNT } from '@/entities/room.entity';
import { RoomEvent, RoomEventType } from '@/entities/room-events';
import { RoomResult } from '@/entities/room-errors';
import { DEFAULT_ROOM_SETTINGS, RoomSettings } from '@/entities/room-settings.value';
import { PlayerIdentity } from '@/types/player-identity';
import { generateId } from '@/utils/generate-id';
import { logger } from '@/utils/logger';

class RoomsService {
    private readonly DISCONNECT_GRACE_MS = 30 * 1000;
    private readonly INACTIVE_ROOM_TTL_MS = 60 * 1000;

    private readonly ROOM_CODE_LENGTH = 6;
    private readonly ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    private readonly roomRepository: IRoomRepository = inMemoryRoomRepository;
    private readonly timers: IRoomTimers = roomTimersHelper;
    private readonly presenter: IRoomPresenter = roomPresenter;

    private readonly chatLimiter = new RateLimiterMemory({ points: 5, duration: 3 });
    private readonly drawLimiter = new RateLimiterMemory({ points: 60, duration: 1 });

    private generateRoomCode = (): string => {
        let code = '';

        do {
            code = Array.from(
                { length: this.ROOM_CODE_LENGTH },
                () => this.ROOM_CODE_ALPHABET[crypto.randomInt(this.ROOM_CODE_ALPHABET.length)],
            ).join('');
        } while (this.roomRepository.exists(code));

        return code;
    };

    private normalizeRoomCode = (code: string): string => code.trim().toUpperCase();

    private findRoom = (code: string): Room | null =>
        this.roomRepository.findByCode(this.normalizeRoomCode(code));

    private roomNotFound = <T>(): Services.Responses.RoomActionDTO<T> => ({
        success: false,
        data: Services.Responses.RoomsServiceErrorCode.ROOM_NOT_FOUND,
    });

    private isRateLimited = async (limiter: RateLimiterMemory, key: string): Promise<boolean> => {
        try {
            await limiter.consume(key);
            return false;
        } catch {
            return true;
        }
    };

    private parseSettingsInput = (
        input: Services.Params.RoomSettingsInputDTO,
        defaults: {
            maxPlayers: number;
            rounds: number;
            drawTimeSeconds: number;
            hintsEnabled: boolean;
            categoryId: number;
        },
    ): RoomSettings | null => {
        const settingsSchema = z.object({
            maxPlayers: z.number().int().default(defaults.maxPlayers),
            rounds: z.number().int().default(defaults.rounds),
            drawTimeSeconds: z.number().int().default(defaults.drawTimeSeconds),
            hintsEnabled: z.boolean().default(defaults.hintsEnabled),
            categoryId: z.number().int().default(defaults.categoryId),
        });

        const settingsParseResult = settingsSchema.safeParse(input);

        return settingsParseResult.success ? RoomSettings.create(settingsParseResult.data) : null;
    };

    private toActionResult = <T>(result: RoomResult<T>): Services.Responses.RoomActionDTO<T> =>
        result;

    private commit = (room: Room): void => {
        const events = room.pullEvents();

        if (this.roomRepository.exists(room.code)) {
            this.roomRepository.save(room);
        }

        this.presenter.publish(room, events);

        events.forEach((event) => this.handleEvent(room, event));
    };

    private handleEvent = (room: Room, event: RoomEvent): void => {
        const roomCode = room.code;

        switch (event.type) {
            case RoomEventType.TURN_CHOOSING_STARTED:
                this.timers.cancel({ roomCode, keyPrefix: 'turn' });
                this.timers.schedule({
                    roomCode,
                    key: 'turn',
                    at: event.deadline,
                    callback: () => this.onChooseWordTimeout(roomCode, event.turnId),
                });
                return;

            case RoomEventType.TURN_DRAWING_STARTED:
                this.timers.cancel({ roomCode, keyPrefix: 'turn' });
                this.timers.schedule({
                    roomCode,
                    key: 'turn',
                    at: event.deadline,
                    callback: () => this.onDrawTimeout(roomCode, event.turnId),
                });
                event.hintTimes.forEach((at, index) => {
                    this.timers.schedule({
                        roomCode,
                        key: `hint:${index}`,
                        at,
                        callback: () => this.onHintTime(roomCode, event.turnId),
                    });
                });
                return;

            case RoomEventType.TURN_ENDED:
                this.timers.cancel({ roomCode, keyPrefix: 'hint' });
                this.timers.schedule({
                    roomCode,
                    key: 'turn',
                    at: event.resultsUntil,
                    callback: () => {
                        this.onTurnResultsEnd(roomCode, event.result.turnId).catch(
                            (error: unknown) => {
                                logger.error('onTurnResultsEnd -> Failed to start next turn:');
                                logger.error(error);
                            },
                        );
                    },
                });
                return;

            case RoomEventType.GAME_FINISHED:
                this.timers.cancel({ roomCode, keyPrefix: 'hint' });
                this.timers.schedule({
                    roomCode,
                    key: 'turn',
                    at: event.resultsUntil,
                    callback: () => this.onGameResultsEnd(roomCode, event.gameId),
                });
                this.recordGameInBackground(event);
                return;

            case RoomEventType.GAME_ABORTED:
                this.timers.cancel({ roomCode, keyPrefix: 'turn' });
                this.timers.cancel({ roomCode, keyPrefix: 'hint' });
                return;

            case RoomEventType.PLAYER_LEFT:
            case RoomEventType.PLAYER_RECONNECTED:
                this.timers.cancel({ roomCode, keyPrefix: `disconnect:${event.playerId}` });
                return;

            case RoomEventType.ROOM_EMPTIED:
                this.timers.cancelAll(roomCode);
                this.roomRepository.delete(roomCode);
                return;

            default:
                return;
        }
    };

    private recordGameInBackground = (
        event: Extract<RoomEvent, { type: RoomEventType.GAME_FINISHED }>,
    ): void => {
        const registeredPlayers = event.results.flatMap((result) =>
            result.userId === null
                ? []
                : [
                      {
                          userId: result.userId,
                          place: result.place,
                          score: result.score,
                          wordsGuessed: result.wordsGuessed,
                          wordsDrawn: result.wordsDrawn,
                      },
                  ],
        );

        statsService
            .recordGame({
                categoryId: event.categoryId,
                rounds: event.roundsTotal,
                playersCount: event.results.length,
                startedAt: new Date(event.startedAt),
                finishedAt: new Date(event.finishedAt),
                registeredPlayers,
            })
            .catch((error: unknown) => {
                logger.error('recordGameInBackground -> Failed to record game statistics:');
                logger.error(error);
            });
    };

    private pickWordOptions = async (room: Room): Promise<string[]> =>
        categoriesService.pickRandomWords({
            categoryId: room.settings.categoryId,
            excludeWords: room.game?.usedWords ?? [],
            count: WORD_OPTIONS_COUNT,
        });

    private onChooseWordTimeout = (roomCode: string, turnId: number): void => {
        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.autoChooseWord({ turnId, now: Date.now() });
        this.commit(room);
    };

    private onDrawTimeout = (roomCode: string, turnId: number): void => {
        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.endTurnByTimeout({ turnId, now: Date.now() });
        this.commit(room);
    };

    private onHintTime = (roomCode: string, turnId: number): void => {
        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.revealHint({ turnId });
        this.commit(room);
    };

    private onTurnResultsEnd = async (roomCode: string, turnId: number): Promise<void> => {
        const roomBeforeFetch = this.roomRepository.findByCode(roomCode);

        if (roomBeforeFetch === null) {
            return;
        }

        const wordOptions = roomBeforeFetch.game?.isLastRoundFinished
            ? []
            : await this.pickWordOptions(roomBeforeFetch);

        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.continueAfterTurnResults({ turnId, wordOptions, now: Date.now() });
        this.commit(room);
    };

    private onGameResultsEnd = (roomCode: string, gameId: string): void => {
        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.finishGameResults({ gameId });
        this.commit(room);
    };

    private onDisconnectGraceExpired = (roomCode: string, playerId: string): void => {
        const room = this.roomRepository.findByCode(roomCode);

        if (room === null) {
            return;
        }

        room.removeIfStillDisconnected({ playerId, now: Date.now() });
        this.commit(room);
    };

    createRoom = async (
        player: PlayerIdentity,
        params: Services.Params.CreateRoomDTO,
    ): Promise<Services.Responses.CreateRoomDTO> => {
        const defaultCategory = await categoriesService.findDefault();

        if (defaultCategory === null) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.CATEGORY_NOT_FOUND,
            };
        }

        const settings = this.parseSettingsInput(params, {
            ...DEFAULT_ROOM_SETTINGS,
            categoryId: defaultCategory.id,
        });

        if (settings === null) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.INVALID_PARAMS,
            };
        }

        const category = await categoriesService.findById(settings.categoryId);

        if (category === null) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.CATEGORY_NOT_FOUND,
            };
        }

        const room = Room.create({
            code: this.generateRoomCode(),
            hostId: player.id,
            settings,
            now: Date.now(),
        });

        this.roomRepository.save(room);

        return {
            success: true,
            data: { code: room.code },
        };
    };

    getRoomInfo = ({ code }: Services.Params.RoomCodeDTO): Services.Responses.GetRoomInfoDTO => {
        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        return {
            success: true,
            data: {
                code: room.code,
                playersCount: room.players.length,
                maxPlayers: room.settings.maxPlayers,
                state: room.roomState,
            },
        };
    };

    joinRoom = (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Services.Responses.RoomActionDTO => {
        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const joinResult = room.join({
            player: {
                id: player.id,
                displayName: player.displayName,
                isGuest: player.isGuest,
                userId: player.userId,
            },
            now: Date.now(),
        });

        if (!joinResult.success) {
            return joinResult;
        }

        this.timers.cancel({ roomCode: room.code, keyPrefix: `disconnect:${player.id}` });
        this.commit(room);
        this.presenter.sendSnapshot(room, player.id);

        return {
            success: true,
            data: null,
        };
    };

    leaveRoom = (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Services.Responses.RoomActionDTO => {
        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const leaveResult = room.leave({ playerId: player.id, now: Date.now() });
        this.commit(room);

        return this.toActionResult(leaveResult);
    };

    handleDisconnect = (player: PlayerIdentity, { code }: Services.Params.RoomCodeDTO): void => {
        const room = this.findRoom(code);

        if (room === null) {
            return;
        }

        const now = Date.now();
        const markDisconnectedResult = room.markDisconnected({ playerId: player.id, now });

        if (!markDisconnectedResult.success) {
            return;
        }

        this.commit(room);

        this.timers.schedule({
            roomCode: room.code,
            key: `disconnect:${player.id}`,
            at: now + this.DISCONNECT_GRACE_MS,
            callback: () => this.onDisconnectGraceExpired(room.code, player.id),
        });
    };

    kickPlayer = (
        player: PlayerIdentity,
        { code, targetPlayerId }: Services.Params.KickPlayerDTO,
    ): Services.Responses.RoomActionDTO => {
        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const kickResult = room.kick({ byPlayerId: player.id, targetPlayerId, now: Date.now() });
        this.commit(room);

        return this.toActionResult(kickResult);
    };

    updateSettings = async (
        player: PlayerIdentity,
        { code, settings: settingsInput }: Services.Params.UpdateRoomSettingsDTO,
    ): Promise<Services.Responses.RoomActionDTO> => {
        const roomBeforeFetch = this.findRoom(code);

        if (roomBeforeFetch === null) {
            return this.roomNotFound();
        }

        const currentSettings = roomBeforeFetch.settings;

        const settings = this.parseSettingsInput(settingsInput, {
            maxPlayers: currentSettings.maxPlayers,
            rounds: currentSettings.rounds,
            drawTimeSeconds: currentSettings.drawTimeSeconds,
            hintsEnabled: currentSettings.hintsEnabled,
            categoryId: currentSettings.categoryId,
        });

        if (settings === null) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.INVALID_PARAMS,
            };
        }

        const category = await categoriesService.findById(settings.categoryId);

        if (category === null) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.CATEGORY_NOT_FOUND,
            };
        }

        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const updateResult = room.updateSettings({ byPlayerId: player.id, settings });
        this.commit(room);

        return this.toActionResult(updateResult);
    };

    startGame = async (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Promise<Services.Responses.RoomActionDTO> => {
        const roomBeforeFetch = this.findRoom(code);

        if (roomBeforeFetch === null) {
            return this.roomNotFound();
        }

        const wordOptions =
            roomBeforeFetch.roomState === RoomState.WAITING
                ? await categoriesService.pickRandomWords({
                      categoryId: roomBeforeFetch.settings.categoryId,
                      excludeWords: [],
                      count: WORD_OPTIONS_COUNT,
                  })
                : [];

        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const startResult = room.startGame({
            byPlayerId: player.id,
            gameId: generateId(),
            wordOptions,
            now: Date.now(),
        });
        this.commit(room);

        return this.toActionResult(startResult);
    };

    chooseWord = (
        player: PlayerIdentity,
        { code, word }: Services.Params.ChooseWordDTO,
    ): Services.Responses.RoomActionDTO => {
        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const chooseResult = room.chooseWord({ playerId: player.id, word, now: Date.now() });
        this.commit(room);

        return this.toActionResult(chooseResult);
    };

    private performDrawAction = async (
        player: PlayerIdentity,
        code: string,
        action: (room: Room) => RoomResult,
    ): Promise<Services.Responses.RoomActionDTO> => {
        if (await this.isRateLimited(this.drawLimiter, player.id)) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.TOO_MANY_REQUESTS,
            };
        }

        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const actionResult = action(room);
        this.commit(room);

        return this.toActionResult(actionResult);
    };

    startStroke = (
        player: PlayerIdentity,
        { code, tool, color, size, points }: Services.Params.StartStrokeDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) =>
            room.startStroke({ playerId: player.id, tool, color, size, points }),
        );

    addStrokePoints = (
        player: PlayerIdentity,
        { code, points }: Services.Params.AddStrokePointsDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) =>
            room.addStrokePoints({ playerId: player.id, points }),
        );

    endStroke = (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) => room.endStroke({ playerId: player.id }));

    fill = (
        player: PlayerIdentity,
        { code, point, color }: Services.Params.FillDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) =>
            room.fill({ playerId: player.id, point, color }),
        );

    undo = (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) => room.undo({ playerId: player.id }));

    clear = (
        player: PlayerIdentity,
        { code }: Services.Params.RoomCodeDTO,
    ): Promise<Services.Responses.RoomActionDTO> =>
        this.performDrawAction(player, code, (room) => room.clear({ playerId: player.id }));

    sendChatMessage = async (
        player: PlayerIdentity,
        { code, text }: Services.Params.SendChatMessageDTO,
    ): Promise<Services.Responses.SendChatMessageDTO> => {
        if (await this.isRateLimited(this.chatLimiter, player.id)) {
            return {
                success: false,
                data: Services.Responses.RoomsServiceErrorCode.TOO_MANY_REQUESTS,
            };
        }

        const room = this.findRoom(code);

        if (room === null) {
            return this.roomNotFound();
        }

        const sendResult = room.sendChatMessage({ playerId: player.id, text, now: Date.now() });
        this.commit(room);

        return sendResult;
    };

    cleanupInactiveRooms = (): { deletedRoomsCount: number } => {
        const now = Date.now();

        const isInactive = (room: Room): boolean => {
            if (room.players.length === 0) {
                return now - room.createdAt > this.INACTIVE_ROOM_TTL_MS;
            }

            return room.players.every(
                (player) =>
                    player.disconnectedAt !== null &&
                    now - player.disconnectedAt > this.INACTIVE_ROOM_TTL_MS,
            );
        };

        const inactiveRooms = this.roomRepository.findAll().filter(isInactive);

        inactiveRooms.forEach((room) => {
            this.timers.cancelAll(room.code);
            this.roomRepository.delete(room.code);
        });

        return { deletedRoomsCount: inactiveRooms.length };
    };
}

export const roomsService = new RoomsService();
