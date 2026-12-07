import { prisma } from '../config/database';
import { env } from '../config/env';
import { ApiError } from '../utils/apiResponse';
import { dateOnly, showDto, showSeatDto, seatSummary } from '../utils/mappers';
import { releaseExpiredSeatLocks } from '../utils/seatMaintenance';

const SHOW_INCLUDE = {
  movie: true,
  screen: true,
  theatre: { include: { city: true } },
} as const;

async function loadShow(showId: number) {
  const show = await prisma.show.findUnique({
    where: { id: showId },
    include: SHOW_INCLUDE,
  });
  if (!show) throw ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
  return show;
}

function assertShowBookable(show: Awaited<ReturnType<typeof loadShow>>) {
  if (show.status === 'CANCELLED') {
    throw ApiError.conflict('This show has been cancelled.', 'SHOW_CANCELLED');
  }
  if (dateOnly(show.showDate) < new Date().toISOString().slice(0, 10)) {
    throw ApiError.conflict('This show has already passed.', 'SHOW_PASSED');
  }
}

export const seatService = {
  async getSeats(showId: number, viewerId?: number) {
    await releaseExpiredSeatLocks(prisma, showId);
    const show = await loadShow(showId);

    const rows = await prisma.showSeat.findMany({
      where: { showId },
      include: { seat: true },
      orderBy: [{ seat: { rowLabel: 'asc' } }, { seat: { seatNumber: 'asc' } }],
    });

    const summary = seatSummary(rows);
    const availability = { total: summary.total, booked: summary.booked + summary.locked };

    return {
      show: showDto(show, availability),
      seats: rows.map((row) => showSeatDto(row, show, viewerId)),
      summary,
      pricing: {
        convenienceFeePerSeat: env.CONVENIENCE_FEE_PER_SEAT_PAISE / 100,
        convenienceFeePerSeatPaise: env.CONVENIENCE_FEE_PER_SEAT_PAISE,
        gstPercent: env.GST_PERCENT,
        currency: 'INR',
      },
      lockMinutes: env.SEAT_LOCK_MINUTES,
      serverTime: new Date().toISOString(),
    };
  },

  /**
   * Atomically hold seats for a user. A row-level lock on the show serialises
   * every lock/booking operation for that show, so two users can never both
   * pass the availability check for the same seat.
   */
  async lockSeats(userId: number, showId: number, seatIds: number[]) {
    if (seatIds.length > env.MAX_SEATS_PER_BOOKING) {
      throw ApiError.badRequest(
        `You can select at most ${env.MAX_SEATS_PER_BOOKING} seats.`,
        'TOO_MANY_SEATS',
      );
    }

    return prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Show" WHERE id = ${showId} FOR UPDATE`;
        const show = await tx.show.findUnique({ where: { id: showId }, include: SHOW_INCLUDE });
        if (!show) throw ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');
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
          throw ApiError.badRequest(
            'One or more selected seats do not belong to this show.',
            'INVALID_SEATS',
          );
        }

        const unavailable = showSeats.filter((seat) => seat.status !== 'AVAILABLE');
        if (unavailable.length > 0) {
          throw ApiError.conflict(
            'Some of the requested seats are no longer available.',
            'SEATS_UNAVAILABLE',
            unavailable.map((seat) => ({
              seatId: seat.seatId,
              label: `${seat.seat.rowLabel}${seat.seat.seatNumber}`,
              status: seat.status,
            })),
          );
        }

        const lockedUntil = new Date(Date.now() + env.seatLockMs);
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
          seats: locked.map((row) => showSeatDto(row, show, userId)),
          expiresAt: lockedUntil.toISOString(),
          lockMinutes: env.SEAT_LOCK_MINUTES,
        };
      },
      { timeout: 15000, maxWait: 15000 },
    );
  },

  /** Releases only the calling user's locks; other users' holds are untouched. */
  async unlockSeats(userId: number, showId: number) {
    const show = await prisma.show.findUnique({ where: { id: showId }, select: { id: true } });
    if (!show) throw ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');

    const result = await prisma.showSeat.updateMany({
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
