"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showRouter = void 0;
const express_1 = require("express");
const show_controller_1 = require("../controllers/show.controller");
const seat_controller_1 = require("../controllers/seat.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const movie_validator_1 = require("../validators/movie.validator");
const booking_validator_1 = require("../validators/booking.validator");
const show_validator_1 = require("../validators/show.validator");
exports.showRouter = (0, express_1.Router)();
exports.showRouter.get('/', (0, validation_middleware_1.validate)({ query: show_validator_1.showListQuerySchema }), show_controller_1.showController.list);
exports.showRouter.get('/:showId/seats', (0, validation_middleware_1.validate)({ params: booking_validator_1.showIdSchema }), auth_middleware_1.optionalAuth, seat_controller_1.seatController.list);
exports.showRouter.post('/:showId/seats/lock', (0, validation_middleware_1.validate)({ params: booking_validator_1.showIdSchema, body: booking_validator_1.lockSeatsSchema }), auth_middleware_1.authenticate, seat_controller_1.seatController.lock);
exports.showRouter.delete('/:showId/seats/lock', (0, validation_middleware_1.validate)({ params: booking_validator_1.showIdSchema }), auth_middleware_1.authenticate, seat_controller_1.seatController.unlock);
exports.showRouter.get('/:id', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema }), show_controller_1.showController.getById);
//# sourceMappingURL=show.routes.js.map