import { RequestHandler } from 'express';

import { roomsService } from '@/services/rooms.service';
import { Services } from '@/services/types';
import { Controllers } from '@/controllers/types';
import { SharedErrorCode } from '@/controllers/types/dto/responses/shared/shared.response';
import { PlayerLocals } from '@/types/authenticated-locals';
import { logger } from '@/utils/logger';

class RoomsController {
    createRoom: RequestHandler<
        unknown,
        Controllers.Responses.CreateRoomResponse,
        Controllers.Params.CreateRoomBodyDTO,
        unknown,
        PlayerLocals
    > = async (req, res) => {
        const createRoomResult = await roomsService.createRoom(res.locals.player, req.body);

        if (!createRoomResult.success) {
            const errorCode = createRoomResult.data;

            if (errorCode === Services.Responses.RoomsServiceErrorCode.INVALID_PARAMS) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.CreateRoomErrorCode.INVALID_PARAMS },
                });
                return;
            }

            if (errorCode === Services.Responses.RoomsServiceErrorCode.CATEGORY_NOT_FOUND) {
                res.status(400).send({
                    success: false,
                    error: { code: Controllers.Responses.CreateRoomErrorCode.CATEGORY_NOT_FOUND },
                });
                return;
            }

            logger.error(`createRoom -> Unexpected error code: ${errorCode}`);
            res.status(500).send({
                success: false,
                error: { code: SharedErrorCode.INTERNAL_ERROR },
            });
            return;
        }

        res.status(200).send({
            success: true,
            result: {
                code: createRoomResult.data.code,
            },
        });
    };

    getRoomInfo: RequestHandler<
        Controllers.Params.RoomCodeParamsDTO,
        Controllers.Responses.GetRoomInfoResponse
    > = (req, res) => {
        const getRoomInfoResult = roomsService.getRoomInfo({ code: req.params.code });

        if (!getRoomInfoResult.success) {
            res.status(404).send({
                success: false,
                error: { code: Controllers.Responses.GetRoomInfoErrorCode.ROOM_NOT_FOUND },
            });
            return;
        }

        const roomInfo = getRoomInfoResult.data;

        res.status(200).send({
            success: true,
            result: {
                code: roomInfo.code,
                playersCount: roomInfo.playersCount,
                maxPlayers: roomInfo.maxPlayers,
                state: roomInfo.state,
            },
        });
    };
}

export const roomsController = new RoomsController();
