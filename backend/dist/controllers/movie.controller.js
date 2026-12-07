"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.movieController = void 0;
const movie_service_1 = require("../services/movie.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.movieController = {
    list: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await movie_service_1.movieService.list(req.query);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Movies retrieved successfully', 200, result.pagination);
    }),
    getById: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const movie = await movie_service_1.movieService.getById(Number(req.params.id));
        return (0, apiResponse_1.sendSuccess)(res, movie, 'Movie retrieved successfully');
    }),
    nowShowing: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const query = req.query;
        const result = await movie_service_1.movieService.nowShowing(query.page, query.limit, query.cityId);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Now showing movies retrieved successfully', 200, result.pagination);
    }),
    comingSoon: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const query = req.query;
        const result = await movie_service_1.movieService.comingSoon(query.page, query.limit);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Upcoming movies retrieved successfully', 200, result.pagination);
    }),
    search: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const query = req.query;
        const result = await movie_service_1.movieService.search(query.query, query.page, query.limit);
        return (0, apiResponse_1.sendSuccess)(res, result.items, 'Search results retrieved successfully', 200, result.pagination);
    }),
};
//# sourceMappingURL=movie.controller.js.map