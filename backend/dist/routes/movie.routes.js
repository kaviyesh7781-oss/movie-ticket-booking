"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.movieRouter = void 0;
const express_1 = require("express");
const movie_controller_1 = require("../controllers/movie.controller");
const validation_middleware_1 = require("../middleware/validation.middleware");
const movie_validator_1 = require("../validators/movie.validator");
exports.movieRouter = (0, express_1.Router)();
exports.movieRouter.get('/', (0, validation_middleware_1.validate)({ query: movie_validator_1.movieListQuerySchema }), movie_controller_1.movieController.list);
exports.movieRouter.get('/now-showing', (0, validation_middleware_1.validate)({ query: movie_validator_1.movieListQuerySchema }), movie_controller_1.movieController.nowShowing);
exports.movieRouter.get('/coming-soon', (0, validation_middleware_1.validate)({ query: movie_validator_1.movieListQuerySchema }), movie_controller_1.movieController.comingSoon);
exports.movieRouter.get('/search', (0, validation_middleware_1.validate)({ query: movie_validator_1.movieSearchQuerySchema }), movie_controller_1.movieController.search);
exports.movieRouter.get('/:id', (0, validation_middleware_1.validate)({ params: movie_validator_1.idParamSchema }), movie_controller_1.movieController.getById);
//# sourceMappingURL=movie.routes.js.map