"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRouter = void 0;
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const auth_validator_1 = require("../validators/auth.validator");
exports.userRouter = (0, express_1.Router)();
exports.userRouter.use(auth_middleware_1.authenticate);
exports.userRouter.get('/me', user_controller_1.userController.me);
exports.userRouter.patch('/me', (0, validation_middleware_1.validate)({ body: auth_validator_1.updateProfileSchema }), user_controller_1.userController.updateMe);
exports.userRouter.patch('/me/password', (0, validation_middleware_1.validate)({ body: auth_validator_1.changePasswordSchema }), user_controller_1.userController.changePassword);
//# sourceMappingURL=user.routes.js.map