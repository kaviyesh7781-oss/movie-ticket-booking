import { seatService } from '../services/seat.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const seatController = {
  list: asyncHandler(async (req, res) => {
    const showId = Number(req.params.showId);
    const result = await seatService.getSeats(showId, req.user?.id);
    return sendSuccess(res, result, 'Seat availability retrieved successfully');
  }),

  lock: asyncHandler(async (req, res) => {
    const result = await seatService.lockSeats(
      req.user!.id,
      Number(req.params.showId),
      req.body.seatIds,
    );
    return sendSuccess(res, result, 'Seats locked successfully', 201);
  }),

  unlock: asyncHandler(async (req, res) => {
    const result = await seatService.unlockSeats(req.user!.id, Number(req.params.showId));
    return sendSuccess(res, result, 'Seat locks released');
  }),
};
