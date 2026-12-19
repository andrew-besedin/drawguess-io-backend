import { DrawPoint, FillOperation, StrokeOperation } from './draw-operation.value';

export enum RoomEventType {
    PLAYER_JOINED = 'PLAYER_JOINED',
    PLAYER_RECONNECTED = 'PLAYER_RECONNECTED',
    PLAYER_DISCONNECTED = 'PLAYER_DISCONNECTED',
    PLAYER_LEFT = 'PLAYER_LEFT',
    HOST_CHANGED = 'HOST_CHANGED',
    SETTINGS_UPDATED = 'SETTINGS_UPDATED',
    GAME_STARTED = 'GAME_STARTED',
    TURN_CHOOSING_STARTED = 'TURN_CHOOSING_STARTED',
    TURN_DRAWING_STARTED = 'TURN_DRAWING_STARTED',
    HINT_REVEALED = 'HINT_REVEALED',
    PLAYER_GUESSED = 'PLAYER_GUESSED',
    CLOSE_GUESS = 'CLOSE_GUESS',
    CHAT_MESSAGE = 'CHAT_MESSAGE',
    STROKE_STARTED = 'STROKE_STARTED',
    STROKE_POINTS_ADDED = 'STROKE_POINTS_ADDED',
    STROKE_ENDED = 'STROKE_ENDED',
    FILL_ADDED = 'FILL_ADDED',
    OPERATION_UNDONE = 'OPERATION_UNDONE',
    CANVAS_CLEARED = 'CANVAS_CLEARED',
    TURN_ENDED = 'TURN_ENDED',
    GAME_FINISHED = 'GAME_FINISHED',
    GAME_ABORTED = 'GAME_ABORTED',
    RETURNED_TO_WAITING = 'RETURNED_TO_WAITING',
    ROOM_EMPTIED = 'ROOM_EMPTIED',
}

export enum PlayerLeaveReason {
    LEFT = 'LEFT',
    KICKED = 'KICKED',
    DISCONNECTED = 'DISCONNECTED',
}

export enum TurnEndReason {
    ALL_GUESSED = 'ALL_GUESSED',
    TIME_UP = 'TIME_UP',
    DRAWER_LEFT = 'DRAWER_LEFT',
}

export type TurnPlayerPoints = {
    playerId: string;
    points: number;
};

export type TurnResult = {
    turnId: number;
    drawerId: string;
    word: string | null;
    reason: TurnEndReason;
    points: TurnPlayerPoints[];
};

export type GameResultEntry = {
    playerId: string;
    displayName: string;
    isGuest: boolean;
    userId: string | null;
    place: number;
    score: number;
    wordsGuessed: number;
    wordsDrawn: number;
};

export type RoomEvent =
    | { type: RoomEventType.PLAYER_JOINED; playerId: string }
    | { type: RoomEventType.PLAYER_RECONNECTED; playerId: string }
    | { type: RoomEventType.PLAYER_DISCONNECTED; playerId: string }
    | { type: RoomEventType.PLAYER_LEFT; playerId: string; reason: PlayerLeaveReason }
    | { type: RoomEventType.HOST_CHANGED; hostId: string }
    | { type: RoomEventType.SETTINGS_UPDATED }
    | { type: RoomEventType.GAME_STARTED; gameId: string; roundsTotal: number }
    | {
          type: RoomEventType.TURN_CHOOSING_STARTED;
          turnId: number;
          round: number;
          drawerId: string;
          wordOptions: string[];
          deadline: number;
      }
    | {
          type: RoomEventType.TURN_DRAWING_STARTED;
          turnId: number;
          drawerId: string;
          word: string;
          mask: string;
          deadline: number;
          hintTimes: number[];
      }
    | { type: RoomEventType.HINT_REVEALED; turnId: number; mask: string }
    | {
          type: RoomEventType.PLAYER_GUESSED;
          turnId: number;
          playerId: string;
          points: number;
          word: string;
      }
    | { type: RoomEventType.CLOSE_GUESS; turnId: number; playerId: string }
    | {
          type: RoomEventType.CHAT_MESSAGE;
          messageId: number;
          playerId: string;
          text: string;
          sentAt: number;
      }
    | { type: RoomEventType.STROKE_STARTED; drawerId: string; stroke: StrokeOperation }
    | { type: RoomEventType.STROKE_POINTS_ADDED; drawerId: string; points: DrawPoint[] }
    | { type: RoomEventType.STROKE_ENDED; drawerId: string }
    | { type: RoomEventType.FILL_ADDED; drawerId: string; fill: FillOperation }
    | { type: RoomEventType.OPERATION_UNDONE; drawerId: string }
    | { type: RoomEventType.CANVAS_CLEARED; drawerId: string }
    | { type: RoomEventType.TURN_ENDED; result: TurnResult; resultsUntil: number }
    | {
          type: RoomEventType.GAME_FINISHED;
          gameId: string;
          categoryId: number;
          roundsTotal: number;
          startedAt: number;
          finishedAt: number;
          results: GameResultEntry[];
          resultsUntil: number;
      }
    | { type: RoomEventType.GAME_ABORTED }
    | { type: RoomEventType.RETURNED_TO_WAITING }
    | { type: RoomEventType.ROOM_EMPTIED };
