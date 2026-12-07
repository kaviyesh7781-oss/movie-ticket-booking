"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = void 0;
const admin_service_1 = require("../services/admin.service");
const booking_service_1 = require("../services/booking.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.adminController = {
    createMovie: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const movie = await admin_service_1.adminService.createMovie(req.body);
        return (0, apiResponse_1.sendSuccess)(res, movie, 'Movie created successfully', 201);
    }),
    updateMovie: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const movie = await admin_service_1.adminService.updateMovie(Number(req.params.id), req.body);
        return (0, apiResponse_1.sendSuccess)(res, movie, 'Movie updated successfully');
    }),
    deleteMovie: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await admin_service_1.adminService.deleteMovie(Number(req.params.id));
        return (0, apiResponse_1.sendSuccess)(res, result, result.message);
    }),
    createTheatre: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const theatre = await admin_service_1.adminService.createTheatre(req.body);
        return (0, apiResponse_1.sendSuccess)(res, theatre, 'Theatre created successfully', 201);
    }),
    createShow: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const show = await admin_service_1.adminService.createShow(req.body);
        return (0, apiResponse_1.sendSuccess)(res, show, 'Show created successfully', 201);
    }),
    updateShow: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const show = await admin_service_1.adminService.updateShow(Number(req.params.id), req.body);
        return (0, apiResponse_1.sendSuccess)(res, show, 'Show updated successfully');
    }),
    listBookings: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await admin_service_1.adminService.listBookings(req.query);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Bookings retrieved successfully', 200, result.pagination);
    }),
    getBooking: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const booking = await booking_service_1.bookingService.getById(Number(req.params.id), req.user.id, true);
        return (0, apiResponse_1.sendSuccess)(res, booking, 'Booking retrieved successfully');
    }),
    dashboard: (0, apiResponse_1.asyncHandler)(async (_req, res) => {
        const dashboard = await admin_service_1.adminService.dashboard();
        return (0, apiResponse_1.sendSuccess)(res, dashboard, 'Dashboard retrieved successfully');
    }),
};
//# sourceMappingURL=admin.controller.js.map