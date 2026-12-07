import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { addDaysISO, todayISO } from '../src/utils/dates';
import {
  createMovie,
  createShowFixture,
  createUser,
  login,
  seatId,
  unique,
} from './helpers/fixtures';

describe('admin API', () => {
  it('protects admin routes with authentication and RBAC', async () => {
    await request(app).get('/api/admin/dashboard').expect(401);

    const user = await createUser();
    const userToken = await login(user.email);
    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    expect(forbidden.body.errorCode).toBe('ADMIN_ONLY');

    const admin = await createUser('ADMIN');
    const adminToken = await login(admin.email);
    const dashboard = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(dashboard.body.data).toMatchObject({
      movies: expect.any(Number),
      theatres: expect.any(Number),
      ticketsSold: expect.any(Number),
    });
    expect(dashboard.body.data.bookings).toMatchObject({
      total: expect.any(Number),
      confirmed: expect.any(Number),
      cancelled: expect.any(Number),
      pending: expect.any(Number),
    });
    expect(dashboard.body.data.revenue.totalRupees).toBeGreaterThanOrEqual(0);
  });

  it('creates, updates and soft-deletes movies', async () => {
    const admin = await createUser('ADMIN');
    const token = await login(admin.email);

    const created = await request(app)
      .post('/api/admin/movies')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: unique('Admin Movie'),
        description: 'A movie created through the admin API by the automated test suite.',
        language: ['Tamil'],
        genre: ['Drama'],
        formats: ['2D'],
        duration: 111,
        rating: 7.1,
        releaseDate: addDaysISO(todayISO(), 10),
        certification: 'U',
        status: 'COMING_SOON',
      })
      .expect(201);

    const movieId = created.body.data.id;
    expect(created.body.data.status).toBe('COMING_SOON');

    const updated = await request(app)
      .put(`/api/admin/movies/${movieId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 8.4, status: 'NOW_SHOWING' })
      .expect(200);
    expect(updated.body.data).toMatchObject({ rating: 8.4, status: 'NOW_SHOWING' });

    const removed = await request(app)
      .delete(`/api/admin/movies/${movieId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(removed.body.data).toMatchObject({ deleted: false, deactivated: true });

    await request(app).get(`/api/movies/${movieId}`).expect(404);
    await request(app)
      .put('/api/admin/movies/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 1 })
      .expect(404);
  });

  it('creates theatres with seats and schedules shows', async () => {
    const admin = await createUser('ADMIN');
    const token = await login(admin.email);
    const movie = await createMovie();
    const fixture = await createShowFixture({ movie });

    const theatre = await request(app)
      .post('/api/admin/theatres')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: unique('Admin Theatre'),
        address: '99 Admin Avenue, Test City',
        cityId: fixture.city.id,
        screens: [{ screenName: 'Screen A', totalSeats: 24 }],
      })
      .expect(201);

    expect(theatre.body.data.screens).toHaveLength(1);
    const screen = theatre.body.data.screens[0];
    expect(screen.totalSeats).toBe(24);

    const show = await request(app)
      .post('/api/admin/shows')
      .set('Authorization', `Bearer ${token}`)
      .send({
        movieId: movie.id,
        theatreId: theatre.body.data.id,
        screenId: screen.id,
        showDate: addDaysISO(todayISO(), 2),
        startTime: '18:30',
        silverPrice: 11000,
        goldPrice: 17000,
        platinumPrice: 24000,
      })
      .expect(201);

    expect(show.body.data).toMatchObject({
      screenName: 'Screen A',
      startTime: '18:30',
      status: 'ACTIVE',
      seatsCreated: 24,
    });

    const duplicate = await request(app)
      .post('/api/admin/shows')
      .set('Authorization', `Bearer ${token}`)
      .send({
        movieId: movie.id,
        theatreId: theatre.body.data.id,
        screenId: screen.id,
        showDate: addDaysISO(todayISO(), 2),
        startTime: '18:30',
        silverPrice: 11000,
        goldPrice: 17000,
        platinumPrice: 24000,
      })
      .expect(409);
    expect(duplicate.body.errorCode).toBe('SHOW_TIME_CONFLICT');

    const cancelled = await request(app)
      .put(`/api/admin/shows/${show.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CANCELLED' })
      .expect(200);
    expect(cancelled.body.data.status).toBe('CANCELLED');
  });

  it('lets admins inspect bookings while users cannot', async () => {
    const fixture = await createShowFixture();
    const customer = await createUser();
    const customerToken = await login(customer.email);
    const a1 = seatId(fixture, 'A1');

    await request(app)
      .post(`/api/shows/${fixture.show.id}/seats/lock`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ seatIds: [a1] })
      .expect(201);

    const booking = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ showId: fixture.show.id, seatIds: [a1] })
      .expect(201);

    const admin = await createUser('ADMIN');
    const adminToken = await login(admin.email);

    const list = await request(app)
      .get(`/api/admin/bookings?userId=${customer.user.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({
      id: booking.body.data.booking.id,
      userId: customer.user.id,
    });
    expect(list.body.data[0].user.email).toBe(customer.email);

    const detail = await request(app)
      .get(`/api/admin/bookings/${booking.body.data.booking.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(detail.body.data.id).toBe(booking.body.data.booking.id);

    await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    await request(app)
      .get(`/api/bookings/${booking.body.data.booking.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
  });
});
