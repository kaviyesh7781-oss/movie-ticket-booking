"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseExpiredSeatLocks = releaseExpiredSeatLocks;
exports.expireStaleBookings = expireStaleBookings;
const database_1 = require("../config/database");
const env_1 = require("../config/env");
/**
 * Release temporary holds whose 5-minute window elapsed.
 * Seats attached to a pending booking are NOT released here — the booking
 * expiry routine decides their fate so a payment confirmation is never raced.
 */
async function releaseExpiredSeatLocks(client = database_1.prisma, showId) {
    const result = await client.showSeat.updateMany({
        where: {
            status: 'LOCKED',
            lockedUntil: { lt: new Date() },
            bookingId: null,
            ...(showId ? { showId } : {}),
        },
        data: {
            status: 'AVAILABLE',
            lockedBy: null,
            lockedUntil: null,
        },
    });
    return result.count;
}
/**
 * Lazily fail PENDING bookings that were never paid within the payment window,
 * returning their seats to the pool. Safe to call before seat/booking reads.
 */
async function expireStaleBookings() {
    const cutoff = new Date(Date.now() - env_1.env.paymentWindowMs);
    const stale = await database_1.prisma.booking.findMany({
        where: {
            bookingStatus: 'PENDING',
            paymentStatus: 'PENDING',
            createdAt: { lt: cutoff },
        },
        select: { id: true, showId: true },
        take: 50,
    });
    let expired = 0;
    for (const booking of stale) {
        try {
            await database_1.prisma.$transaction(async (tx) => {
                await tx.$queryRaw `SELECT id FROM "Show" WHERE id = ${booking.showId} FOR UPDATE`;
                const updated = await tx.booking.updateMany({
                    where: { id: booking.id, bookingStatus: 'PENDING', paymentStatus: 'PENDING' },
                    data: { bookingStatus: 'FAILED', paymentStatus: 'FAILED' },
                });
                if (updated.count === 0)
                    return;
                await tx.showSeat.updateMany({
                    where: { bookingId: booking.id, status: 'LOCKED' },
                    data: {
                        status: 'AVAILABLE',
                        lockedBy: null,
                        lockedUntil: null,
                        bookingId: null,
                    },
                });
                await tx.payment.updateMany({
                    where: { bookingId: booking.id, status: { in: ['CREATED', 'PENDING'] } },
                    data: { status: 'FAILED' },
                });
                expired += 1;
            });
        }
        catch {
            // A concurrent payment/verification may hold the row; skip and retry later.
        }
    }
    return expired;
}
//# sourceMappingURL=seatMaintenance.js.map