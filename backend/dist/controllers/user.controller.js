"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userController = void 0;
const auth_service_1 = require("../services/auth.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.userController = {
    me: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const profile = await auth_service_1.authService.profile(req.user.id);
        return (0, apiResponse_1.sendSuccess)(res, profile, 'Profile retrieved successfully');
    }),
    updateMe: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const user = await auth_service_1.authService.updateProfile(req.user.id, req.body);
        return (0, apiResponse_1.sendSuccess)(res, user, 'Profile updated successfully');
    }),
    changePassword: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await auth_service_1.authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
        return (0, apiResponse_1.sendSuccess)(res, result, result.message);
    }),
};
//# sourceMappingURL=user.controller.js.map