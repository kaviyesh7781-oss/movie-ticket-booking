import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/database';
import { addDaysISO, todayISO } from '../src/utils/dates';
import { createMovie, createShowFixture } from './helpers/fixtures';

describe('catalog API', () => {
  it('lists active cities', async () => {
    const fixture = await createShowFixture();

    const response = await request(app).get('/api/cities').expect(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    const city = response.body.data.find((item: { id: number }) => item.id === fixture.city.id);
    expect(city).toMatchObject({ name: fixture.city.name, state: 'Test State' });
  });

  it('lists, filters and searches movies', async () => {
    const nowShowing = await createMovie();
    const comingSoon = await createMovie({ status: 'COMING_SOON' });

    const list = await request(app).get('/api/movies?limit=100').expect(200);
    const ids = list.body.data.map((movie: { id: number }) => movie.id);
    expect(ids).toEqual(expect.arrayContaining([nowShowing.id, comingSoon.id]));
    expect(list.body.pagination).toMatchObject({ page: 1, limit: 100 });

    const now = await request(app).get('/api/movies/now-showing?limit=100').expect(200);
    const nowIds = now.body.data.map((movie: { id: number }) => movie.id);
    expect(nowIds).toContain(nowShowing.id);
    expect(nowIds).not.toContain(comingSoon.id);

    const coming = await request(app).get('/api/movies/coming-soon?limit=100').expect(200);
    const comingIds = coming.body.data.map((movie: { id: number }) => movie.id);
    expect(comingIds).toContain(comingSoon.id);
    expect(comingIds).not.toContain(nowShowing.id);

    const search = await request(app)
      .get(`/api/movies/search?query=${encodeURIComponent(nowShowing.title)}`)
      .expect(200);
    expect(search.body.data[0]).toMatchObject({ id: nowShowing.id, title: nowShowing.title });

    const genre = await request(app)
      .get('/api/movies?genre=Sci-Fi&limit=100')
      .expect(200);
    expect(genre.body.data.map((movie: { id: number }) => movie.id)).toContain(nowShowing.id);

    await request(app).get('/api/movies/search').expect(422);
    await request(app).get('/api/movies/999999').expect(404);
    await request(app).get('/api/movies/not-a-number').expect(422);
  });

  it('returns frontend-ready movie fields', async () => {
    const movie = await createMovie();
    const response = await request(app).get(`/api/movies/${movie.id}`).expect(200);

    expect(response.body.data).toMatchObject({
      id: movie.id,
      title: movie.title,
      genres: ['Sci-Fi', 'Thriller'],
      languages: ['English', 'Tamil'],
      status: 'NOW_SHOWING',
    });
    expect(response.body.data.poster).toBeTruthy();
  });

  it('filters movies by city using active shows', async () => {
    const fixture = await createShowFixture();

    const response = await request(app)
      .get(`/api/movies/now-showing?cityId=${fixture.city.id}&limit=100`)
      .expect(200);
    expect(response.body.data.map((movie: { id: number }) => movie.id)).toContain(fixture.movie.id);

    const otherCity = await prisma.city.create({
      data: { name: `Other-${Date.now()}`, state: 'Test State' },
    });
    const empty = await request(app)
      .get(`/api/movies/now-showing?cityId=${otherCity.id}&limit=100`)
      .expect(200);
    expect(empty.body.data).toEqual([]);
  });

  it('lists theatres for a city and shows for a movie/date', async () => {
    const fixture = await createShowFixture();
    const showDate = addDaysISO(todayISO(), 1);

    const theatres = await request(app)
      .get(`/api/theatres?cityId=${fixture.city.id}`)
      .expect(200);
    expect(theatres.body.data).toHaveLength(1);
    expect(theatres.body.data[0]).toMatchObject({
      id: fixture.theatre.id,
      name: fixture.theatre.name,
      totalScreens: 1,
    });

    const byMovie = await request(app)
      .get(`/api/theatres?cityId=${fixture.city.id}&movieId=${fixture.movie.id}&date=${showDate}`)
      .expect(200);
    expect(byMovie.body.data).toHaveLength(1);

    const shows = await request(app)
      .get(`/api/shows?movieId=${fixture.movie.id}&cityId=${fixture.city.id}&date=${showDate}`)
      .expect(200);
    expect(shows.body.data).toHaveLength(1);
    expect(shows.body.data[0]).toMatchObject({
      id: fixture.show.id,
      time: '19:45',
      movieId: fixture.movie.id,
      totalSeats: 96,
      availableSeats: 96,
      prices: { silver: 140, gold: 180, platinum: 270 },
    });

    const noShows = await request(app)
      .get(`/api/shows?movieId=${fixture.movie.id}&cityId=${fixture.city.id}&date=${addDaysISO(todayISO(), 4)}`)
      .expect(200);
    expect(noShows.body.data).toEqual([]);

    await request(app).get('/api/shows?date=02-12-2026').expect(422);
    await request(app).get(`/api/theatres/${fixture.theatre.id}`).expect(200);
    await request(app).get('/api/theatres/999999').expect(404);
  });

  it('returns the seat map for a show with prices and summary', async () => {
    const fixture = await createShowFixture();

    const response = await request(app)
      .get(`/api/shows/${fixture.show.id}/seats`)
      .expect(200);

    expect(response.body.data.seats).toHaveLength(96);
    expect(response.body.data.show.id).toBe(fixture.show.id);
    expect(response.body.data.summary).toEqual({
      total: 96,
      available: 96,
      locked: 0,
      booked: 0,
    });
    expect(response.body.data.lockMinutes).toBe(5);
    expect(response.body.data.pricing).toMatchObject({
      convenienceFeePerSeat: 30,
      gstPercent: 18,
      currency: 'INR',
    });

    const silver = response.body.data.seats.find(
      (seat: { label: string }) => seat.label === 'A1',
    );
    expect(silver).toMatchObject({
      row: 'A',
      number: 1,
      category: 'SILVER',
      price: 140,
      pricePaise: 14000,
      status: 'AVAILABLE',
      lockedByMe: false,
    });

    const platinum = response.body.data.seats.find(
      (seat: { label: string }) => seat.label === 'E1',
    );
    expect(platinum).toMatchObject({
      row: 'E',
      number: 1,
      category: 'PLATINUM',
      price: 270,
      pricePaise: 27000,
      status: 'AVAILABLE',
      lockedByMe: false,
    });

    await request(app).get('/api/shows/999999/seats').expect(404);
    await request(app).get('/api/shows/not-a-show/seats').expect(422);
  });
});
