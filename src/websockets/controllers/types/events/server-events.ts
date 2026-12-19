export enum ServerEvent {
    ROOM_JOIN = 'room:join',
    ROOM_LEAVE = 'room:leave',
    ROOM_UPDATE_SETTINGS = 'room:update-settings',
    ROOM_KICK = 'room:kick',

    GAME_START = 'game:start',

    TURN_CHOOSE_WORD = 'turn:choose-word',

    DRAW_STROKE_START = 'draw:stroke-start',
    DRAW_STROKE_POINTS = 'draw:stroke-points',
    DRAW_STROKE_END = 'draw:stroke-end',
    DRAW_FILL = 'draw:fill',
    DRAW_UNDO = 'draw:undo',
    DRAW_CLEAR = 'draw:clear',

    CHAT_SEND = 'chat:send',
}
