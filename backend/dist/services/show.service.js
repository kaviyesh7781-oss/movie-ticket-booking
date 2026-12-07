"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showService = void 0;
const database_1 = require("../config/database");
const apiResponse_1 = require("../utils/apiResponse");
const dates_1 = require("../utils/dates");
const mappers_1 = require("../utils/mappers");
const SHOW_INCLUDE = {
    movie: true,
    screen: true,
    theatre: { include: { city: true } },
};
async function availabilityByShow(showIds) {
    if (showIds.length === 0)
        return new Map();
    const grouped = await database_1.prisma.showSeat.groupBy({
        by: ['showId', 'status'],
        where: { showId: { in: showIds } },
        _count: { _all: true },
    });
    const map = new Map();
    for (const group of grouped) {
        const current = map.get(group.showId) ?? { total: 0, booked: 0 };
        current.total += group._count._all;
        if (group.status !== 'AVAILABLE')
            current.booked += group._count._all;
        map.set(group.showId, current);
    }
    return map;
}
exports.showService = {
    async list(filters) {
        const showDate = (0, dates_1.parseDateOnly)(filters.date ?? (0, dates_1.todayISO)());
        const where = {
            status: 'ACTIVE',
            showDate,
            ...(filters.movieId ? { movieId: filters.movieId } : {}),
            ...(filters.theatreId ? { theatreId: filters.theatreId } : {}),
            ...(filters.cityId ? { theatre: { cityId: filters.cityId, isActive: true } } : {}),
        };
        const shows = await database_1.prisma.show.findMany({
            where,
            orderBy: [{ startTime: 'asc' }],
            include: SHOW_INCLUDE,
        });
        const availability = await availabilityByShow(shows.map((show) => show.id));
        return shows.map((show) => (0, mappers_1.showDto)(show, availability.get(show.id)));
    },
    async getById(id) {
        const show = await database_1.prisma.show.findUnique({ where: { id }, include: SHOW_INCLUDE });
        if (!show)
            throw apiResponse_1.ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
        const availability = await availabilityByShow([id]);
        return (0, mappers_1.showDto)(show, availability.get(id));
    },
};
//# sourceMappingURL=show.service.js.map