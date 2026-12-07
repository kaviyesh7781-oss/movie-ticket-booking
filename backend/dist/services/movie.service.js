"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.movieService = void 0;
const database_1 = require("../config/database");
const apiResponse_1 = require("../utils/apiResponse");
const mappers_1 = require("../utils/mappers");
function titleCase(value) {
    return value
        .toLowerCase()
        .split(/([-\s])/)
        .map((part) => (part.length > 1 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
        .join('');
}
function textVariants(value) {
    return [...new Set([value, value.toUpperCase(), value.toLowerCase(), titleCase(value)])];
}
function buildWhere(filters) {
    const and = [{ isActive: true }];
    if (filters.status)
        and.push({ status: filters.status });
    if (filters.genre) {
        and.push({ OR: textVariants(filters.genre).map((genre) => ({ genre: { has: genre } })) });
    }
    if (filters.language) {
        and.push({
            OR: textVariants(filters.language).map((language) => ({ language: { has: language } })),
        });
    }
    if (filters.cityId) {
        and.push({
            shows: {
                some: { status: 'ACTIVE', theatre: { cityId: filters.cityId, isActive: true } },
            },
        });
    }
    const term = (filters.search ?? filters.query)?.trim();
    if (term) {
        and.push({
            OR: [
                { title: { contains: term, mode: 'insensitive' } },
                { description: { contains: term, mode: 'insensitive' } },
            ],
        });
    }
    return { AND: and };
}
exports.movieService = {
    async list(filters) {
        const where = buildWhere(filters);
        const [movies, total] = await database_1.prisma.$transaction([
            database_1.prisma.movie.findMany({
                where,
                orderBy: [{ status: 'asc' }, { releaseDate: 'desc' }, { id: 'asc' }],
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            }),
            database_1.prisma.movie.count({ where }),
        ]);
        return {
            items: movies.map(mappers_1.movieDto),
            pagination: (0, apiResponse_1.paginationMeta)(filters.page, filters.limit, total),
        };
    },
    async search(query, page, limit) {
        return this.list({ page, limit, query });
    },
    async nowShowing(page, limit, cityId) {
        return this.list({ page, limit, status: 'NOW_SHOWING', cityId });
    },
    async comingSoon(page, limit) {
        return this.list({ page, limit, status: 'COMING_SOON' });
    },
    async getById(id) {
        const movie = await database_1.prisma.movie.findFirst({ where: { id, isActive: true } });
        if (!movie)
            throw apiResponse_1.ApiError.notFound('Movie not found.', 'MOVIE_NOT_FOUND');
        return (0, mappers_1.movieDto)(movie);
    },
};
//# sourceMappingURL=movie.service.js.map