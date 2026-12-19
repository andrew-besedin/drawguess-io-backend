import { roomsService } from '@/services/rooms.service';
import { Services } from '@/services/types';
import { RoomErrorCode } from '@/entities/room-errors';
import { AppSocket } from '@/websockets/types/socket';
import { webSocketRooms } from '@/websockets/internals/rooms';
import { WebSockets } from '@/websockets/types';

class RoomsController {
    private toAck = <T>(
        result: Services.Responses.RoomActionDTO<T>,
    ): WebSockets.Controllers.SocketAckResponse =>
        result.success
            ? { success: true, result: result.data }
            : { success: false, error: { code: result.data } };

    private notInRoom = (): WebSockets.Controllers.SocketAckResponse => ({
        success: false,
        error: { code: RoomErrorCode.PLAYER_NOT_IN_ROOM },
    });

    private findOtherPlayerSocketsInRoom = (socket: AppSocket, roomCode: string): AppSocket[] => {
        const playerSocketIds = socket.nsp.adapter.rooms.get(
            webSocketRooms.getPlayerGroupName(socket.data.player.id),
        );

        return [...(playerSocketIds ?? [])]
            .filter((socketId) => socketId !== socket.id)
            .map((socketId) => socket.nsp.sockets.get(socketId))
            .filter(
                (otherSocket): otherSocket is AppSocket =>
                    otherSocket !== undefined && otherSocket.data.roomCode === roomCode,
            );
    };

    private withRoomCode = async (
        { socket }: WebSockets.Controllers.SocketIOContext,
        action: (code: string) => Promise<WebSockets.Controllers.SocketAckResponse>,
    ): Promise<WebSockets.Controllers.SocketAckResponse> => {
        const { roomCode } = socket.data;

        return roomCode === null ? this.notInRoom() : action(roomCode);
    };

    join = (
        params: WebSockets.Controllers.Params.JoinRoomDTO,
        { socket }: WebSockets.Controllers.SocketIOContext,
    ): WebSockets.Controllers.SocketAckResponse => {
        const { player } = socket.data;
        const code = params.code.trim().toUpperCase();
        const previousRoomCode = socket.data.roomCode;

        if (previousRoomCode !== null && previousRoomCode !== code) {
            roomsService.leaveRoom(player, { code: previousRoomCode });
            socket.leave(webSocketRooms.getRoomGroupName(previousRoomCode));
        }

        socket.data.roomCode = code;

        const joinResult = roomsService.joinRoom(player, { code });

        if (!joinResult.success) {
            socket.data.roomCode = null;
            return this.toAck(joinResult);
        }

        socket.join(webSocketRooms.getRoomGroupName(code));

        this.findOtherPlayerSocketsInRoom(socket, code).forEach((otherSocket) => {
            otherSocket.emit(WebSockets.Presenters.ClientEvent.ROOM_SESSION_REPLACED, { code });
            otherSocket.disconnect(true);
        });

        return this.toAck(joinResult);
    };

    leave = (
        _params: unknown,
        { socket }: WebSockets.Controllers.SocketIOContext,
    ): WebSockets.Controllers.SocketAckResponse => {
        const { roomCode, player } = socket.data;

        if (roomCode === null) {
            return this.notInRoom();
        }

        const leaveResult = roomsService.leaveRoom(player, { code: roomCode });

        socket.leave(webSocketRooms.getRoomGroupName(roomCode));
        socket.data.roomCode = null;

        return this.toAck(leaveResult);
    };

    handleDisconnect = (socket: AppSocket): void => {
        const { roomCode, player } = socket.data;

        if (roomCode === null || this.findOtherPlayerSocketsInRoom(socket, roomCode).length > 0) {
            return;
        }

        roomsService.handleDisconnect(player, { code: roomCode });
    };

    updateSettings = (
        params: WebSockets.Controllers.Params.UpdateRoomSettingsDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                await roomsService.updateSettings(context.socket.data.player, {
                    code,
                    settings: params.settings,
                }),
            ),
        );

    kick = (
        params: WebSockets.Controllers.Params.KickPlayerDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                roomsService.kickPlayer(context.socket.data.player, {
                    code,
                    targetPlayerId: params.playerId,
                }),
            ),
        );

    startGame = (
        _params: unknown,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(await roomsService.startGame(context.socket.data.player, { code })),
        );

    chooseWord = (
        params: WebSockets.Controllers.Params.ChooseWordDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                roomsService.chooseWord(context.socket.data.player, { code, word: params.word }),
            ),
        );

    startStroke = (
        params: WebSockets.Controllers.Params.StartStrokeDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                await roomsService.startStroke(context.socket.data.player, { code, ...params }),
            ),
        );

    addStrokePoints = (
        params: WebSockets.Controllers.Params.AddStrokePointsDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                await roomsService.addStrokePoints(context.socket.data.player, {
                    code,
                    points: params.points,
                }),
            ),
        );

    endStroke = (
        _params: unknown,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(await roomsService.endStroke(context.socket.data.player, { code })),
        );

    fill = (
        params: WebSockets.Controllers.Params.FillDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(await roomsService.fill(context.socket.data.player, { code, ...params })),
        );

    undo = (
        _params: unknown,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(await roomsService.undo(context.socket.data.player, { code })),
        );

    clear = (
        _params: unknown,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(await roomsService.clear(context.socket.data.player, { code })),
        );

    sendChatMessage = (
        params: WebSockets.Controllers.Params.SendChatMessageDTO,
        context: WebSockets.Controllers.SocketIOContext,
    ): Promise<WebSockets.Controllers.SocketAckResponse> =>
        this.withRoomCode(context, async (code) =>
            this.toAck(
                await roomsService.sendChatMessage(context.socket.data.player, {
                    code,
                    text: params.text,
                }),
            ),
        );
}

export const roomsController = new RoomsController();
