class WebSocketRooms {
    getRoomGroupName = (roomCode: string) => `room-${roomCode}`;

    getPlayerGroupName = (playerId: string) => `player-${playerId}`;
}

export const webSocketRooms = new WebSocketRooms();
