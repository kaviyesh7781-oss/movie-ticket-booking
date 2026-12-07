"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingListQuerySchema = exports.paymentIdParamSchema = exports.verifyPaymentSchema = exports.createOrderSchema = exports.cancelBookingSchema = exports.createBookingSchema = exports.lockSeatsSchema = exports.showIdSchema = exports.seatIdsSchema = void 0;
const zod_1 = require("zod");
const env_1 = require("../config/env");
exports.seatIdsSchema = zod_1.z
    .array(zod_1.z.coerce.number().int().positive())
    .min(1, 'Select at least one seat')
    .max(env_1.env.MAX_SEATS_PER_BOOKING, `You can select at most ${env_1.env.MAX_SEATS_PER_BOOKING} seats`)
    .refine((ids) => new Set(ids).size === ids.length, 'Duplicate seat ids are not allowed');
exports.showIdSchema = zod_1.z.object({
    showId: zod_1.z.coerce.number().int().positive(),
});
exports.lockSeatsSchema = zod_1.z.object({
    seatIds: exports.seatIdsSchema,
});
exports.createBookingSchema = zod_1.z.object({
    showId: zod_1.z.coerce.number().int().positive(),
    seatIds: exports.seatIdsSchema,
});
exports.cancelBookingSchema = zod_1.z.object({
    reason: zod_1.z.string().trim().max(250).optional(),
});
exports.createOrderSchema = zod_1.z.object({
    bookingId: zod_1.z.coerce.number().int().positive(),
});
exports.verifyPaymentSchema = zod_1.z.object({
    bookingId: zod_1.z.coerce.number().int().positive(),
    gatewayOrderId: zod_1.z.string().trim().min(3),
    gatewayPaymentId: zod_1.z.string().trim().min(3).optional(),
    signature: zod_1.z.string().trim().min(3).optional(),
    paymentMethod: zod_1.z.string().trim().max(50).optional(),
});
exports.paymentIdParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive(),
});
exports.bookingListQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
});
//# sourceMappingURL=booking.validator.js.map