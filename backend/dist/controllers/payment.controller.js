"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentController = void 0;
const payment_service_1 = require("../services/payment.service");
const apiResponse_1 = require("../utils/apiResponse");
exports.paymentController = {
    createOrder: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await payment_service_1.paymentService.createOrder(req.user.id, req.body.bookingId);
        return (0, apiResponse_1.sendSuccess)(res, result, 'Payment order created', 201);
    }),
    verify: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await payment_service_1.paymentService.verify(req.user.id, req.body);
        return (0, apiResponse_1.sendSuccess)(res, result, result.alreadyConfirmed ? 'Payment already verified' : 'Payment verified and booking confirmed');
    }),
    status: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const result = await payment_service_1.paymentService.status(Number(req.params.id), req.user.id, req.user.role === 'ADMIN');
        return (0, apiResponse_1.sendSuccess)(res, result, 'Payment status retrieved successfully');
    }),
    webhook: (0, apiResponse_1.asyncHandler)(async (req, res) => {
        const signature = req.headers['x-razorpay-signature'];
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
        let parsed = {};
        try {
            parsed = JSON.parse(rawBody.toString('utf8'));
        }
        catch {
            parsed = {};
        }
        const result = await payment_service_1.paymentService.webhook(rawBody, signature, parsed);
        return res.status(200).json({ success: true, ...result });
    }),
};
//# sourceMappingURL=payment.controller.js.map