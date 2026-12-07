"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRouter = exports.paymentWebhookRouter = void 0;
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const env_1 = require("../config/env");
const payment_controller_1 = require("../controllers/payment.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const booking_validator_1 = require("../validators/booking.validator");
/** Mounted before express.json() so the raw body is available for signature checks. */
exports.paymentWebhookRouter = (0, express_1.Router)();
exports.paymentWebhookRouter.post('/', (0, express_1.raw)({ type: '*/*', limit: '256kb' }), payment_controller_1.paymentController.webhook);
exports.paymentRouter = (0, express_1.Router)();
const paymentLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env_1.env.isTest,
    message: {
        success: false,
        message: 'Too many payment requests. Please try again shortly.',
        errorCode: 'PAYMENT_RATE_LIMITED',
    },
});
exports.paymentRouter.use(auth_middleware_1.authenticate);
exports.paymentRouter.post('/create-order', paymentLimiter, (0, validation_middleware_1.validate)({ body: booking_validator_1.createOrderSchema }), payment_controller_1.paymentController.createOrder);
exports.paymentRouter.post('/verify', paymentLimiter, (0, validation_middleware_1.validate)({ body: booking_validator_1.verifyPaymentSchema }), payment_controller_1.paymentController.verify);
exports.paymentRouter.get('/:id/status', (0, validation_middleware_1.validate)({ params: booking_validator_1.paymentIdParamSchema }), payment_controller_1.paymentController.status);
//# sourceMappingURL=payment.routes.js.map