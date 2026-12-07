"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showController = void 0;
const show_service_1 = require("../services/show.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.showController = {
    list: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const shows = await show_service_1.showService.list(req.query);
        return (0, apiResponse_1.sendSuccess)(res, shows, 'Shows retrieved successfully');
    }),
    getById: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const show = await show_service_1.showService.getById(Number(req.params.id));
        return (0, apiResponse_1.sendSuccess)(res, show, 'Show retrieved successfully');
    }),
};
//# sourceMappingURL=show.controller.js.map