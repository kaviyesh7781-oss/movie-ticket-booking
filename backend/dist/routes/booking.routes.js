"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingRouter = void 0;
const express_1 = require("express");
const booking_controller_1 = require("../controllers/booking.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const movie_validator_1 = require("../validators/movie.validator");
const booking_validator_1 = require("../validators/booking.validator");
exports.bookingRouter = (0, express_1.Router)();
exports.bookingRouter.use(auth_middleware_1.authenticate);
exports.bookingRouter.post('/', (0, validation_middleware_1.validate)({ body: booking_validator_1.createBookingSchema }), booking_controller_1.bookingController.create);
exports.bookingRouter.get('/', (0, validation_middleware_1.validate)({ query: booking_validator_1.bookingListQuerySchema }), booking_controller_1.bookingController.list);
exports.bookingRouter.get('/:id', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema }), booking_controller_1.bookingController.getById);
exports.bookingRouter.post('/:id/cancel', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema, body: booking_validator_1.cancelBookingSchema }), booking_controller_1.bookingController.cancel);
exports.bookingRouter.get('/:id/ticket', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema }), booking_controller_1.bookingController.ticket);
//# sourceMappingURL=booking.routes.js.map