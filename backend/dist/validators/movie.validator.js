"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.idParamSchema = exports.movieSearchQuerySchema = exports.movieListQuerySchema = exports.updateMovieSchema = exports.createMovieSchema = void 0;
const zod_1 = require("zod");
const movieBodyBase = {
    title: zod_1.z.string().trim().min(1).max(160),
    description: zod_1.z.string().trim().min(10).max(4000),
    posterUrl: zod_1.z.string().url().optional().nullable().or(zod_1.z.literal('')),
    bannerUrl: zod_1.z.string().url().optional().nullable().or(zod_1.z.literal('')),
    posterTheme: zod_1.z.record(zod_1.z.unknown()).optional().nullable(),
    language: zod_1.z.array(zod_1.z.string().trim().min(1)).min(1),
    genre: zod_1.z.array(zod_1.z.string().trim().min(1)).min(1),
    formats: zod_1.z.array(zod_1.z.string().trim().min(1)).optional(),
    duration: zod_1.z.coerce.number().int().min(1).max(600),
    rating: zod_1.z.coerce.number().min(0).max(10),
    votes: zod_1.z.string().trim().max(20).optional().nullable(),
    releaseDate: zod_1.z.coerce.date(),
    certification: zod_1.z.string().trim().min(1).max(10),
    director: zod_1.z.string().trim().max(120).optional().nullable(),
    cast: zod_1.z.array(zod_1.z.string().trim().min(1)).optional(),
    status: zod_1.z.enum(['NOW_SHOWING', 'COMING_SOON']).optional(),
    isActive: zod_1.z.boolean().optional(),
};
exports.createMovieSchema = zod_1.z.object(movieBodyBase);
exports.updateMovieSchema = zod_1.z.object(movieBodyBase).partial();
exports.movieListQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(12),
    search: zod_1.z.string().trim().max(100).optional(),
    query: zod_1.z.string().trim().max(100).optional(),
    genre: zod_1.z.string().trim().max(40).optional(),
    language: zod_1.z.string().trim().max(40).optional(),
    status: zod_1.z.enum(['NOW_SHOWING', 'COMING_SOON']).optional(),
    cityId: zod_1.z.coerce.number().int().positive().optional(),
});
exports.movieSearchQuerySchema = zod_1.z.object({
    query: zod_1.z.string().trim().min(1, 'Search query is required').max(100),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(12),
});
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.coerce.number().int().positive(),
});
//# sourceMappingURL=movie.validator.js.map