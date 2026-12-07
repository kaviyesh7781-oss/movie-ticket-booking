import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/database';
import {
  createShowFixture,
  createUser,
  getSeatStatus,
  login,
  seatId,
} from './helpers/fixtures';

async function loginUser() {
  const account = await createUser();
  const token = await login(account.email);
  return { ...account, token };
}

describe('seat concurrency', () => {
  it('serialises simultaneous locks so only one user wins a seat', async () => {
    const fixture = await createShowFixture();
    const first = await loginUser();
    const second = await loginUser();
    const a1 = seatId(fixture, 'A1');

    const [firstResult, secondResult] = await Promise.all([
      request(app)
        .post(`/api/shows/${fixture.show.id}/seats/lock`)
        .set('Authorization', `Bearer ${first.token}`)
        .send({ seatIds: [a1] }),
      request(app)
        .post(`/api/shows/${fixture.show.id}/seats/lock`)
        .set('Authorization', `Bearer ${second.token}`)
        .send({ seatIds: [a1] }),
    ]);

    const statuses = [firstResult.status, secondResult.status].sort();
    expect(statuses).toEqual([201, 409]);

    const seat = await getSeatStatus(fixture, 'A1');
    expect(seat?.status).toBe('LOCKED');
    expect([first.user.id, second.user.id]).toContain(seat?.lockedBy);
  });

  it('allows simultaneous locks on different seats', async () => {
    const fixture = await createShowFixture();
    const first = await loginUser();
    const second = await loginUser();

    const results = await Promise.all(
      ['A1', 'A2'].map((label, index) =>
        request(app)
          .post(`/api/shows/${fixture.show.id}/seats/lock`)
          .set('Authorization', `Bearer ${index === 0 ? first.token : second.token}`)
          .send({ seatIds: [seatId(fixture, label)] }),
      ),
    );

    expect(results.map((result) => result.status)).toEqual([201, 201]);
    expect((await getSeatStatus(fixture, 'A1'))?.status).toBe('LOCKED');
    expect((await getSeatStatus(fixture, 'A2'))?.status).toBe('LOCKED');
  });

  it('creates only one booking when the same locked seats are submitted twice', async () => {
    const fixture = await createShowFixture();
    const user = await loginUser();
    const a1 = seatId(fixture, 'A1');
    const a2 = seatId(fixture, 'A2');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ seatIds: [a1, a2] })
      .expect(201);

    const payload = { showId: fixture.show.id, seatIds: [a1, a2] };
    const [firstResult, secondResult] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send(payload),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send(payload),
    ]);

    const statuses = [firstResult.status, secondResult.status].sort();
    expect(statuses).toEqual([201, 409]);

    const bookings = await prisma.booking.findMany({
      where: { userId: user.user.id, showId: fixture.show.id },
    });
    expect(bookings).toHaveLength(1);
    expect(bookings[0].numberOfSeats).toBe(2);

    const seats = await prisma.showSeat.findMany({
      where: { showId: fixture.show.id, seatId: { in: [a1, a2] } },
    });
    expect(seats.every((seat) => seat.bookingId === bookings[0].id)).toBe(true);
  });

  it('does not let a second user book seats locked by someone else', async () => {
    const fixture = await createShowFixture();
    const owner = await loginUser();
    const intruder = await loginUser();
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${intruder.token}`)
      .send({ showId: fixture.show.id, seatIds: [a1] })
      .expect(409);
    expect(response.body.errorCode).toBe('SEATS_NOT_LOCKED');
  });

  it('frees expired holds before serving the seat map', async () => {
    const fixture = await createShowFixture();
    const user = await loginUser();
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ seatIds: [a1] })
      .expect(201);

    await prisma.showSeat.updateMany({
      where: { showId: fixture.show.id, seatId: a1 },
      data: { lockedUntil: new Date(Date.now() - 60_000) },
    });

    const map = await request(app).get(`/api/shows/${fixture.show.id}/seats`).expect(200);
    const seat = map.body.data.seats.find((item: { label: string }) => item.label === 'A1');
    expect(seat).toMatchObject({ status: 'AVAILABLE', lockedByMe: false });
    expect(map.body.data.summary.locked).toBe(0);
  });
});
