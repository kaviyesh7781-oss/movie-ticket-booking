import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../config/database';
import { env } from '../config/env';

type DbClient = PrismaClient | Prisma.TransactionClient;

/**
 * Release temporary holds whose 5-minute window elapsed.
 * Seats attached to a pending booking are NOT released here — the booking
 * expiry routine decides their fate so a payment confirmation is never raced.
 */
export async function releaseExpiredSeatLocks(
  client: DbClient = prisma,
  showId?: number,
): Promise<number> {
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
export async function expireStaleBookings(): Promise<number> {
  const cutoff = new Date(Date.now() - env.paymentWindowMs);
  const stale = await prisma.booking.findMany({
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
      await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Show" WHERE id = ${booking.showId} FOR UPDATE`;
        const updated = await tx.booking.updateMany({
          where: { id: booking.id, bookingStatus: 'PENDING', paymentStatus: 'PENDING' },
          data: { bookingStatus: 'FAILED', paymentStatus: 'FAILED' },
        });
        if (updated.count === 0) return;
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
    } catch {
      // A concurrent payment/verification may hold the row; skip and retry later.
    }
  }
  return expired;
}
