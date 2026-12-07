"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingController = void 0;
const booking_service_1 = require("../services/booking.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.bookingController = {
    create: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const { showId, seatIds } = req.body;
        const result = await booking_service_1.bookingService.create(req.user.id, showId, seatIds);
        return (0, apiResponse_1.sendSuccess)(res, result, 'Booking created. Complete payment to confirm.', 201);
    }),
    list: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const query = req.query;
        const page = Number(query.page) || 1;
        const limit = Math.min(50, Number(query.limit) || 10);
        const result = await booking_service_1.bookingService.listForUser(req.user.id, page, limit);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Bookings retrieved successfully', 200, result.pagination);
    }),
    getById: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const booking = await booking_service_1.bookingService.getById(Number(req.params.id), req.user.id, req.user.role === 'ADMIN');
        return (0, apiResponse_1.sendSuccess)(res, booking, 'Booking retrieved successfully');
    }),
    cancel: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await booking_service_1.bookingService.cancel(Number(req.params.id), req.user.id, req.user.role === 'ADMIN', req.body?.reason);
        return (0, apiResponse_1.sendSuccess)(res, result, 'Booking cancelled successfully');
    }),
    ticket: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await booking_service_1.bookingService.getTicket(Number(req.params.id), req.user.id, req.user.role === 'ADMIN');
        return (0, apiResponse_1.sendSuccess)(res, result, 'Ticket retrieved successfully');
    }),
};
//# sourceMappingURL=booking.controller.js.map