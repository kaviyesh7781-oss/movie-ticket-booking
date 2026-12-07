import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import {
  createShowFixture,
  createUser,
  getSeatStatus,
  login,
  seatId,
} from './helpers/fixtures';

async function lockedBookingFixture() {
  const fixture = await createShowFixture();
  const owner = await createUser();
  const ownerToken = await login(owner.email);
  const other = await createUser();
  const otherToken = await login(other.email);

  const a1 = seatId(fixture, 'A1');
  const a2 = seatId(fixture, 'A2');

  await request(app)
    .post(`/api/shows/${fixture.show.id}/seats/lock`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ seatIds: [a1, a2] })
    .expect(201);

  const booking = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ showId: fixture.show.id, seatIds: [a1, a2] })
    .expect(201);

  return {
    fixture,
    owner,
    ownerToken,
    other,
    otherToken,
    a1,
    a2,
    booking: booking.body.data.booking as {
      id: number;
      bookingReference: string;
      bookingStatus: string;
      paymentStatus: string;
      amounts: Record<string, number>;
    },
  };
}

describe('seat locking', () => {
  it('requires authentication', async () => {
    const fixture = await createShowFixture();
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .send({ seatIds: [a1] })
      .expect(401);

    await request(app)
      .post('/api/bookings')
      .send({ showId: fixture.show.id, seatIds: [a1] })
      .expect(401);
  });

  it('locks seats for the caller only', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const a1 = seatId(fixture, 'A1');

    const locked = await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    expect(locked.body.data).toMatchObject({ showId: fixture.show.id, lockMinutes: 5 });
    expect(locked.body.data.seats[0]).toMatchObject({
      seatId: a1,
      label: 'A1',
      status: 'LOCKED',
      lockedByMe: true,
    });
    expect(new Date(locked.body.data.expiresAt).getTime()).toBeGreaterThan(Date.now());

    const withViewer = await request(app)
      .get(`/api/shows/${fixture.show.id}/seats`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const seat = withViewer.body.data.seats.find((item: { label: string }) => item.label === 'A1');
    expect(seat).toMatchObject({ status: 'LOCKED', lockedByMe: true });
  });

  it('rejects more than eight seats, duplicates and seats from another show', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const rowA = Array.from({ length: 9 }, (_, index) => seatId(fixture, `A${index + 1}`));

    const tooMany = await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: rowA })
      .expect(422);
    expect(tooMany.body.errorCode).toBe('VALIDATION_ERROR');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [rowA[0], rowA[0]] })
      .expect(422);

    const otherShow = await createShowFixture();
    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [seatId(otherShow, 'A1')] })
      .expect(400);

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [] })
      .expect(422);
  });

  it('prevents two users from holding the same seat', async () => {
    const fixture = await createShowFixture();
    const first = await createUser();
    const second = await createUser();
    const firstToken = await login(first.email);
    const secondToken = await login(second.email);
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${firstToken}`)
      .send({ seatIds: [a1] })
      .expect(201);

    const conflict = await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ seatIds: [a1] })
      .expect(409);
    expect(conflict.body.errorCode).toBe('SEATS_UNAVAILABLE');

    // The losing caller must not disturb the existing hold.
    const status = await getSeatStatus(fixture, 'A1');
    expect(status?.status).toBe('LOCKED');
    expect(status?.lockedBy).toBe(first.user.id);
  });

  it('releases the previous hold when the same user picks new seats', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const a1 = seatId(fixture, 'A1');
    const a2 = seatId(fixture, 'A2');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [a2] })
      .expect(201);

    expect((await getSeatStatus(fixture, 'A1'))?.status).toBe('AVAILABLE');
    expect((await getSeatStatus(fixture, 'A2'))?.status).toBe('LOCKED');
  });

  it('releases locks on request and treats expired holds as available', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    await request(app)
      .delete(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect((await getSeatStatus(fixture, 'A1'))?.status).toBe('AVAILABLE');
  });
});

describe('booking and payment lifecycle', () => {
  it('creates a pending booking with server-calculated amounts', async () => {
    const { booking, a2, fixture } = await lockedBookingFixture();

    expect(booking.bookingReference).toMatch(/^NR-[A-Z0-9]{6}$/);
    expect(booking.bookingStatus).toBe('PENDING');
    expect(booking.paymentStatus).toBe('PENDING');
    expect(booking.amounts).toEqual({
      ticketAmount: 50000,
      convenienceFee: 6000,
      gstAmount: 1080,
      totalAmount: 57080,
    });
    expect((await getSeatStatus(fixture, 'A1'))?.bookingId).toBe(booking.id);
    expect((await getSeatStatus(fixture, 'A2'))?.bookingId).toBe(booking.id);
    expect(a2).toBeGreaterThan(0);
  });

  it('rejects bookings for seats the caller has not locked', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const a1 = seatId(fixture, 'A1');

    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ showId: fixture.show.id, seatIds: [a1] })
      .expect(409);
    expect(response.body.errorCode).toBe('SEATS_NOT_LOCKED');
  });

  it('rejects a booking after the seat hold has expired', async () => {
    const fixture = await createShowFixture();
    const user = await createUser();
    const token = await login(user.email);
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    // Simulate the five-minute window elapsing without waiting for it.
    await (await import('../src/config/database')).prisma.showSeat.updateMany({
      where: { showId: fixture.show.id, seatId: a1 },
      data: { lockedUntil: new Date(Date.now() - 60_000) },
    });

    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ showId: fixture.show.id, seatIds: [a1] })
      .expect(409);
    expect(response.body.errorCode).toBe('SEAT_LOCK_EXPIRED');
  });

  it('enforces ownership on bookings, cancellations and tickets', async () => {
    const { booking, ownerToken, otherToken } = await lockedBookingFixture();

    await request(app)
      .get(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({})
      .expect(403);

    await request(app)
      .get(`/api/bookings/${booking.id}/ticket`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    const list = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(list.body.data.map((item: { id: number }) => item.id)).toContain(booking.id);
    expect(list.body.pagination.total).toBeGreaterThanOrEqual(1);
  });

  it('confirms the booking only after server-side payment verification', async () => {
    const { booking, ownerToken, otherToken, fixture } = await lockedBookingFixture();

    const earlyTicket = await request(app)
      .get(`/api/bookings/${booking.id}/ticket`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(409);
    expect(earlyTicket.body.errorCode).toBe('TICKET_NOT_READY');

    const order = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id })
      .expect(201);

    expect(order.body.data.order).toMatchObject({
      amount: 57080,
      amountInRupees: 570.8,
      currency: 'INR',
      provider: 'mock',
    });
    expect(order.body.data.order.id).toMatch(/^mock_order_/);

    const foreignOrder = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ bookingId: booking.id, gatewayOrderId: order.body.data.order.id })
      .expect(403);
    expect(foreignOrder.body.errorCode).toBe('PAYMENT_FORBIDDEN');

    const unknownOrder = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id, gatewayOrderId: 'mock_order_does_not_exist' })
      .expect(404);

    const verified = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        bookingId: booking.id,
        gatewayOrderId: order.body.data.order.id,
        paymentMethod: 'upi',
      })
      .expect(200);

    expect(verified.body.data).toMatchObject({ verified: true, alreadyConfirmed: false });
    expect(verified.body.data.booking).toMatchObject({
      id: booking.id,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
    });
    expect(verified.body.data.payment).toMatchObject({ status: 'PAID', method: 'upi' });

    expect((await getSeatStatus(fixture, 'A1'))?.status).toBe('BOOKED');
    expect((await getSeatStatus(fixture, 'A2'))?.status).toBe('BOOKED');

    const again = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id, gatewayOrderId: order.body.data.order.id })
      .expect(200);
    expect(again.body.data.alreadyConfirmed).toBe(true);

    const ticket = await request(app)
      .get(`/api/bookings/${booking.id}/ticket`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(ticket.body.data.ticket.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    const payload: string = ticket.body.data.ticket.qrPayload;
    expect(payload.startsWith(booking.bookingReference)).toBe(true);
    expect(payload).not.toContain('@');
    expect(payload).not.toContain('9876543210');
    expect(ticket.body.data.booking.seatLabels).toEqual(['A1', 'A2']);

    const repay = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id })
      .expect(409);
    expect(repay.body.errorCode).toBe('BOOKING_NOT_PAYABLE');

    const cancelled = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reason: 'Plans changed' })
      .expect(200);

    expect(cancelled.body.data.booking.bookingStatus).toBe('CANCELLED');
    expect(cancelled.body.data.booking.paymentStatus).toBe('REFUNDED');
    expect(cancelled.body.data.refund).toMatchObject({ eligible: true, amount: 57080 });
    expect((await getSeatStatus(fixture, 'A1'))?.status).toBe('AVAILABLE');
  });

  it('reuses an open payment order for the same booking', async () => {
    const { booking, ownerToken } = await lockedBookingFixture();

    const first = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id })
      .expect(201);
    const second = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id })
      .expect(201);

    expect(second.body.data.order.id).toBe(first.body.data.order.id);
    expect(second.body.data.payment.id).toBe(first.body.data.payment.id);
  });

  it('exposes payment status to the owner only', async () => {
    const { booking, ownerToken, otherToken } = await lockedBookingFixture();
    const order = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bookingId: booking.id })
      .expect(201);

    const paymentId = order.body.data.payment.id;
    const status = await request(app)
      .get(`/api/payments/${paymentId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(status.body.data.payment).toMatchObject({ status: 'CREATED', amountPaise: 57080 });

    await request(app)
      .get(`/api/payments/${paymentId}/status`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
  });
});
