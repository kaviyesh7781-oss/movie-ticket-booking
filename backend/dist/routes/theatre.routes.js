"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.theatreRouter = exports.cityRouter = void 0;
const express_1 = require("express");
const theatre_controller_1 = require("../controllers/theatre.controller");
const validation_middleware_1 = require("../middleware/validation.middleware");
const movie_validator_1 = require("../validators/movie.validator");
const show_validator_1 = require("../validators/show.validator");
exports.cityRouter = (0, express_1.Router)();
exports.cityRouter.get('/', theatre_controller_1.theatreController.cities);
exports.theatreRouter = (0, express_1.Router)();
exports.theatreRouter.get('/', (0, validation_middleware_1.validate)({ query: show_validator_1.theatreListQuerySchema }), theatre_controller_1.theatreController.list);
exports.theatreRouter.get('/:id', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema }), theatre_controller_1.theatreController.getById);
//# sourceMappingURL=theatre.routes.js.map