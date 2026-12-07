import { bookingService } from '../services/booking.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const bookingController = {
  create: asyncHandler(async (req, res) => {
    const { showId, seatIds } = req.body;
    const result = await bookingService.create(req.user!.id, showId, seatIds);
    return sendSuccess(res, result, 'Booking created. Complete payment to confirm.', 201);
  }),

  list: asyncHandler(async (req, res) => {
    const query = req.query as unknown as { page?: number; limit?: number };
    const page = Number(query.page) || 1;
    const limit = Math.min(50, Number(query.limit) || 10);
    const result = await bookingService.listForUser(req.user!.id, page, limit);
    return sendSuccess(res, result.items, 'Bookings retrieved successfully', 200, result.pagination);
  }),

  getById: asyncHandler(async (req, res) => {
    const booking = await bookingService.getById(
      Number(req.params.id),
      req.user!.id,
      req.user!.role === 'ADMIN',
    );
    return sendSuccess(res, booking, 'Booking retrieved successfully');
  }),

  cancel: asyncHandler(async (req, res) => {
    const result = await bookingService.cancel(
      Number(req.params.id),
      req.user!.id,
      req.user!.role === 'ADMIN',
      req.body?.reason,
    );
    return sendSuccess(res, result, 'Booking cancelled successfully');
  }),

  ticket: asyncHandler(async (req, res) => {
    const result = await bookingService.getTicket(
      Number(req.params.id),
      req.user!.id,
      req.user!.role === 'ADMIN',
    );
    return sendSuccess(res, result, 'Ticket retrieved successfully');
  }),
};
