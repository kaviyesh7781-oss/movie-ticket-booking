"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminBookingQuerySchema = exports.updateShowSchema = exports.createShowSchema = exports.createTheatreSchema = exports.theatreListQuerySchema = exports.showListQuerySchema = void 0;
const zod_1 = require("zod");
exports.showListQuerySchema = zod_1.z.object({
    movieId: zod_1.z.coerce.number().int().positive().optional(),
    cityId: zod_1.z.coerce.number().int().positive().optional(),
    theatreId: zod_1.z.coerce.number().int().positive().optional(),
    date: zod_1.z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
        .optional(),
});
exports.theatreListQuerySchema = zod_1.z.object({
    cityId: zod_1.z.coerce.number().int().positive().optional(),
    movieId: zod_1.z.coerce.number().int().positive().optional(),
    date: zod_1.z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
        .optional(),
});
exports.createTheatreSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(120),
    address: zod_1.z.string().trim().min(5).max(400),
    area: zod_1.z.string().trim().max(120).optional(),
    distanceKm: zod_1.z.coerce.number().min(0).max(500).optional(),
    cityId: zod_1.z.coerce.number().int().positive(),
    facilities: zod_1.z.array(zod_1.z.string().trim().min(1)).optional(),
    screens: zod_1.z
        .array(zod_1.z.object({
        screenName: zod_1.z.string().trim().min(1).max(80),
        totalSeats: zod_1.z.coerce.number().int().min(1).max(500).default(96),
    }))
        .optional(),
});
exports.createShowSchema = zod_1.z.object({
    movieId: zod_1.z.coerce.number().int().positive(),
    theatreId: zod_1.z.coerce.number().int().positive(),
    screenId: zod_1.z.coerce.number().int().positive(),
    showDate: zod_1.z.coerce.date(),
    startTime: zod_1.z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'startTime must be HH:mm'),
    silverPrice: zod_1.z.coerce.number().int().min(0).max(100000),
    goldPrice: zod_1.z.coerce.number().int().min(0).max(100000),
    platinumPrice: zod_1.z.coerce.number().int().min(0).max(100000),
    status: zod_1.z.enum(['ACTIVE', 'CANCELLED']).optional(),
});
exports.updateShowSchema = zod_1.z
    .object({
    showDate: zod_1.z.coerce.date().optional(),
    startTime: zod_1.z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'startTime must be HH:mm')
        .optional(),
    silverPrice: zod_1.z.coerce.number().int().min(0).max(100000).optional(),
    goldPrice: zod_1.z.coerce.number().int().min(0).max(100000).optional(),
    platinumPrice: zod_1.z.coerce.number().int().min(0).max(100000).optional(),
    status: zod_1.z.enum(['ACTIVE', 'CANCELLED']).optional(),
})
    .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');
exports.adminBookingQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
    status: zod_1.z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'FAILED']).optional(),
    paymentStatus: zod_1.z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
    userId: zod_1.z.coerce.number().int().positive().optional(),
});
//# sourceMappingURL=show.validator.js.map