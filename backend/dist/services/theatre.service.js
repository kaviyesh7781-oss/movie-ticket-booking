"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.theatreService = exports.cityService = void 0;
const database_1 = require("../config/database");
const apiResponse_1 = require("../utils/apiResponse");
const mappers_1 = require("../utils/mappers");
const dates_1 = require("../utils/dates");
exports.cityService = {
    async list() {
        const cities = await database_1.prisma.city.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' },
            include: {
                _count: { select: { theatres: { where: { isActive: true } } } },
            },
        });
        return cities.map(mappers_1.cityDto);
    },
};
exports.theatreService = {
    async list(filters) {
        const where = {
            isActive: true,
            ...(filters.cityId ? { cityId: filters.cityId } : {}),
        };
        if (filters.movieId) {
            const showDate = (0, dates_1.parseDateOnly)(filters.date ?? (0, dates_1.todayISO)());
            where.shows = {
                some: {
                    movieId: filters.movieId,
                    status: 'ACTIVE',
                    showDate,
                },
            };
        }
        const theatres = await database_1.prisma.theatre.findMany({
            where,
            orderBy: [{ name: 'asc' }],
            include: {
                city: true,
                screens: { orderBy: { screenName: 'asc' } },
            },
        });
        return theatres.map(mappers_1.theatreDto);
    },
    async getById(id) {
        const theatre = await database_1.prisma.theatre.findFirst({
            where: { id, isActive: true },
            include: {
                city: true,
                screens: {
                    orderBy: { screenName: 'asc' },
                    include: { _count: { select: { seats: { where: { isActive: true } } } } },
                },
            },
        });
        if (!theatre)
            throw apiResponse_1.ApiError.notFound('Theatre not found.', 'THEATRE_NOT_FOUND');
        const upcomingShows = await database_1.prisma.show.findMany({
            where: { theatreId: id, status: 'ACTIVE', showDate: { gte: (0, dates_1.parseDateOnly)((0, dates_1.todayISO)()) } },
            orderBy: [{ showDate: 'asc' }, { startTime: 'asc' }],
            take: 20,
            include: {
                movie: true,
                theatre: { include: { city: true } },
                screen: true,
            },
        });
        return {
            ...(0, mappers_1.theatreDto)({
                ...theatre,
                screens: theatre.screens.map((screen) => ({
                    ...screen,
                    totalSeats: screen._count?.seats ?? screen.totalSeats,
                })),
            }),
            upcomingShowCount: upcomingShows.length,
            upcomingShows: upcomingShows.map((show) => ({
                id: show.id,
                movieId: show.movieId,
                movieTitle: show.movie.title,
                showDate: show.showDate.toISOString().slice(0, 10),
                startTime: show.startTime,
                prices: {
                    silver: show.silverPrice / 100,
                    gold: show.goldPrice / 100,
                    platinum: show.platinumPrice / 100,
                },
            })),
        };
    },
};
//# sourceMappingURL=theatre.service.js.map