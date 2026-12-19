export enum ClientEvent {
    ROOM_STATE = 'room:state',
    ROOM_PLAYER_JOINED = 'room:player-joined',
    ROOM_PLAYER_LEFT = 'room:player-left',
    ROOM_PLAYER_CONNECTION = 'room:player-connection',
    ROOM_HOST_CHANGED = 'room:host-changed',
    ROOM_SETTINGS_UPDATED = 'room:settings-updated',
    ROOM_KICKED = 'room:kicked',
    ROOM_SESSION_REPLACED = 'room:session-replaced',
    ROOM_WAITING = 'room:waiting',

    GAME_STARTED = 'game:started',
    GAME_FINISHED = 'game:finished',
    GAME_ABORTED = 'game:aborted',

    TURN_CHOOSING_WORD = 'turn:choosing-word',
    TURN_WORD_OPTIONS = 'turn:word-options',
    TURN_STARTED = 'turn:started',
    TURN_HINT = 'turn:hint',
    TURN_PLAYER_GUESSED = 'turn:player-guessed',
    TURN_WORD_REVEALED = 'turn:word-revealed',
    TURN_CLOSE_GUESS = 'turn:close-guess',
    TURN_ENDED = 'turn:ended',

    DRAW_STROKE_START = 'draw:stroke-start',
    DRAW_STROKE_POINTS = 'draw:stroke-points',
    DRAW_STROKE_END = 'draw:stroke-end',
    DRAW_FILL = 'draw:fill',
    DRAW_UNDO = 'draw:undo',
    DRAW_CLEAR = 'draw:clear',

    CHAT_MESSAGE = 'chat:message',
}
