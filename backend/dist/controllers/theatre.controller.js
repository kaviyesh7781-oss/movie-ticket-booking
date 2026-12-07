"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.theatreController = void 0;
const theatre_service_1 = require("../services/theatre.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.theatreController = {
    cities: (0, apiResponse_1.asyncHandler)(async (_req, res) => {
        const cities = await theatre_service_1.cityService.list();
        return (0, apiResponse_1.sendSuccess)(res, cities, 'Cities retrieved successfully');
    }),
    list: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const theatres = await theatre_service_1.theatreService.list(req.query);
        return (0, apiResponse_1.sendSuccess)(res, theatres, 'Theatres retrieved successfully');
    }),
    getById: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const theatre = await theatre_service_1.theatreService.getById(Number(req.params.id));
        return (0, apiResponse_1.sendSuccess)(res, theatre, 'Theatre retrieved successfully');
    }),
};
//# sourceMappingURL=theatre.controller.js.map