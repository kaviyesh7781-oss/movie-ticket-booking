"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seatService = void 0;
const database_1 = require("../config/database");
const env_1 = require("../config/env");
const apiResponse_1 = require("../utils/apiResponse");
const mappers_1 = require("../utils/mappers");
const seatMaintenance_1 = require("../utils/seatMaintenance");
const SHOW_INCLUDE = {
    movie: true,
    screen: true,
    theatre: { include: { city: true } },
};
async function loadShow(showId) {
    const show = await database_1.prisma.show.findUnique({
        where: { id: showId },
        include: SHOW_INCLUDE,
    });
    if (!show)
        throw apiResponse_1.ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
    return show;
}
function assertShowBookable(show) {
    if (show.status === 'CANCELLED') {
        throw apiResponse_1.ApiError.conflict('This show has been cancelled.', 'SHOW_CANCELLED');
    }
    if ((0, mappers_1.dateOnly)(show.showDate) < new Date().toISOString().slice(0, 10)) {
        throw apiResponse_1.ApiError.conflict('This show has already passed.', 'SHOW_PASSED');
    }
}
exports.seatService = {
    async getSeats(showId, viewerId) {
        await (0, seatMaintenance_1.releaseExpiredSeatLocks)(database_1.prisma, showId);
        const show = await loadShow(showId);
        const rows = await database_1.prisma.showSeat.findMany({
            where: { showId },
            include: { seat: true },
            orderBy: [{ seat: { rowLabel: 'asc' } }, { seat: { seatNumber: 'asc' } }],
        });
        const summary = (0, mappers_1.seatSummary)(rows);
        const availability = { total: summary.total, booked: summary.booked + summary.locked };
        return {
            show: (0, mappers_1.showDto)(show, availability),
            seats: rows.map((row) => (0, mappers_1.showSeatDto)(row, show, viewerId)),
            summary,
            pricing: {
                convenienceFeePerSeat: env_1.env.CONVENIENCE_FEE_PER_SEAT_PAISE / 100,
                convenienceFeePerSeatPaise: env_1.env.CONVENIENCE_FEE_PER_SEAT_PAISE,
                gstPercent: env_1.env.GST_PERCENT,
                currency: 'INR',
            },
            lockMinutes: env_1.env.SEAT_LOCK_MINUTES,
            serverTime: new Date().toISOString(),
        };
    },
    /**
     * Atomically hold seats for a user. A row-level lock on the show serialises
     * every lock/booking operation for that show, so two users can never both
     * pass the availability check for the same seat.
     */
    async lockSeats(userId, showId, seatIds) {
        if (seatIds.length > env_1.env.MAX_SEATS_PER_BOOKING) {
            throw apiResponse_1.ApiError.badRequest(`You can select at most ${env_1.env.MAX_SEATS_PER_BOOKING} seats.`, 'TOO_MANY_SEATS');
        }
        return database_1.prisma.$transaction(async (tx) => {
            await tx.$queryRaw `SELECT id FROM "Show" WHERE id = ${showId} FOR UPDATE`;
            const show = await tx.show.findUnique({ where: { id: showId }, include: SHOW_INCLUDE });
            if (!show)
                throw apiResponse_1.ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
            assertShowBookable(show);
            // Clear this show's expired holds inside the same critical section.
            await tx.showSeat.updateMany({
                where: {
                    showId,
                    status: 'LOCKED',
                    lockedUntil: { lt: new Date() },
                    bookingId: null,
                },
                data: { status: 'AVAILABLE', lockedBy: null, lockedUntil: null },
            });
            // A user has one active hold set per show. Releasing the previous set
            // makes re-locking idempotent and keeps the flow predictable.
            await tx.showSeat.updateMany({
                where: { showId, lockedBy: userId, status: 'LOCKED', bookingId: null },
                data: { status: 'AVAILABLE', lockedBy: null, lockedUntil: null },
            });
            const showSeats = await tx.showSeat.findMany({
                where: { showId, seatId: { in: seatIds } },
                include: { seat: true },
            });
            if (showSeats.length !== seatIds.length) {
                throw apiResponse_1.ApiError.badRequest('One or more selected seats do not belong to this show.', 'INVALID_SEATS');
            }
            const unavailable = showSeats.filter((seat) => seat.status !== 'AVAILABLE');
            if (unavailable.length > 0) {
                throw apiResponse_1.ApiError.conflict('Some of the requested seats are no longer available.', 'SEATS_UNAVAILABLE', unavailable.map((seat) => ({
                    seatId: seat.seatId,
                    label: `${seat.seat.rowLabel}${seat.seat.seatNumber}`,
                    status: seat.status,
                })));
            }
            const lockedUntil = new Date(Date.now() + env_1.env.seatLockMs);
            await tx.showSeat.updateMany({
                where: { showId, seatId: { in: seatIds }, status: 'AVAILABLE' },
                data: { status: 'LOCKED', lockedBy: userId, lockedUntil, bookingId: null },
            });
            const locked = await tx.showSeat.findMany({
                where: { showId, seatId: { in: seatIds } },
                include: { seat: true },
                orderBy: [{ seat: { rowLabel: 'asc' } }, { seat: { seatNumber: 'asc' } }],
            });
            return {
                showId,
                seats: locked.map((row) => (0, mappers_1.showSeatDto)(row, show, userId)),
                expiresAt: lockedUntil.toISOString(),
                lockMinutes: env_1.env.SEAT_LOCK_MINUTES,
            };
        }, { timeout: 15000, maxWait: 15000 });
    },
    /** Releases only the calling user's locks; other users' holds are untouched. */
    async unlockSeats(userId, showId) {
        const show = await database_1.prisma.show.findUnique({ where: { id: showId }, select: { id: true } });
        if (!show)
            throw apiResponse_1.ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
        const result = await database_1.prisma.showSeat.updateMany({
            where: {
                showId,
                lockedBy: userId,
                status: 'LOCKED',
                bookingId: null,
            },
            data: { status: 'AVAILABLE', lockedBy: null, lockedUntil: null },
        });
        return { released: result.count };
    },
};
//# sourceMappingURL=seat.service.js.map