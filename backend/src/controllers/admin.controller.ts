import { adminService } from '../services/admin.service';
import { bookingService } from '../services/booking.service';
import { asyncHandler, sendSuccess } from '../utils/apiResponse';

export const adminController = {
  createMovie: asyncHandler(async (req, res) => {
    const movie = await adminService.createMovie(req.body);
    return sendSuccess(res, movie, 'Movie created successfully', 201);
  }),

  updateMovie: asyncHandler(async (req, res) => {
    const movie = await adminService.updateMovie(Number(req.params.id), req.body);
    return sendSuccess(res, movie, 'Movie updated successfully');
  }),

  deleteMovie: asyncHandler(async (req, res) => {
    const result = await adminService.deleteMovie(Number(req.params.id));
    return sendSuccess(res, result, result.message);
  }),

  createTheatre: asyncHandler(async (req, res) => {
    const theatre = await adminService.createTheatre(req.body);
    return sendSuccess(res, theatre, 'Theatre created successfully', 201);
  }),

  createShow: asyncHandler(async (req, res) => {
    const show = await adminService.createShow(req.body);
    return sendSuccess(res, show, 'Show created successfully', 201);
  }),

  updateShow: asyncHandler(async (req, res) => {
    const show = await adminService.updateShow(Number(req.params.id), req.body);
    return sendSuccess(res, show, 'Show updated successfully');
  }),

  listBookings: asyncHandler(async (req, res) => {
    const result = await adminService.listBookings(req.query as never);
    return sendSuccess(res, result.items, 'Bookings retrieved successfully', 200, result.pagination);
  }),

  getBooking: asyncHandler(async (req, res) => {
    const booking = await bookingService.getById(Number(req.params.id), req.user!.id, true);
    return sendSuccess(res, booking, 'Booking retrieved successfully');
  }),

  dashboard: asyncHandler(async (_req, res) => {
    const dashboard = await adminService.dashboard();
    return sendSuccess(res, dashboard, 'Dashboard retrieved successfully');
  }),
};
