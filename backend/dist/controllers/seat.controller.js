"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seatController = void 0;
const seat_service_1 = require("../services/seat.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.seatController = {
    list: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const showId = Number(req.params.showId);
        const result = await seat_service_1.seatService.getSeats(showId, req.user?.id);
        return (0, apiResponse_1.sendSuccess)(res, result, 'Seat availability retrieved successfully');
    }),
    lock: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await seat_service_1.seatService.lockSeats(req.user.id, Number(req.params.showId), req.body.seatIds);
        return (0, apiResponse_1.sendSuccess)(res, result, 'Seats locked successfully', 201);
    }),
    unlock: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await seat_service_1.seatService.unlockSeats(req.user.id, Number(req.params.showId));
        return (0, apiResponse_1.sendSuccess)(res, result, 'Seat locks released');
    }),
};
//# sourceMappingURL=seat.controller.js.map