"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const env_1 = require("../config/env");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const auth_validator_1 = require("../validators/auth.validator");
exports.authRouter = (0, express_1.Router)();
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env_1.env.isTest,
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again later.',
        errorCode: 'AUTH_RATE_LIMITED',
    },
});
exports.authRouter.post('/register', authLimiter, (0, validation_middleware_1.validate)({ body: auth_validator_1.registerSchema }), auth_controller_1.authController.register);
exports.authRouter.post('/login', authLimiter, (0, validation_middleware_1.validate)({ body: auth_validator_1.loginSchema }), auth_controller_1.authController.login);
exports.authRouter.get('/me', auth_middleware_1.authenticate, auth_controller_1.authController.me);
exports.authRouter.post('/logout', auth_middleware_1.authenticate, auth_controller_1.authController.logout);
exports.authRouter.patch('/me', auth_middleware_1.authenticate, (0, validation_middleware_1.validate)({ body: auth_validator_1.updateProfileSchema }), auth_controller_1.authController.updateProfile);
exports.authRouter.patch('/password', auth_middleware_1.authenticate, (0, validation_middleware_1.validate)({ body: auth_validator_1.changePasswordSchema }), auth_controller_1.authController.changePassword);
//# sourceMappingURL=auth.routes.js.map