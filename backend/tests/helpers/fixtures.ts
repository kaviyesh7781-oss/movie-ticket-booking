import bcrypt from 'bcrypt';
import type { Role } from '@prisma/client';
import request from 'supertest';
import { prisma } from '../../src/config/database';
import { addDaysISO, parseDateOnly, todayISO } from '../../src/utils/dates';
import { buildSeatLayout } from '../../src/utils/seatLayout';

let sequence = 0;

export const TEST_PASSWORD = 'Test@12345';

export function unique(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

export async function createUser(role: Role = 'USER', password = TEST_PASSWORD) {
  const email = `${unique('user')}@test.nextrow.dev`;
  const user = await prisma.user.create({
    data: {
      name: role === 'ADMIN' ? 'Test Admin' : 'Test User',
      email,
      phone: '9876543210',
      passwordHash: await bcrypt.hash(password, 4),
      role,
    },
  });
  return { user, email, password };
}

export async function login(email: string, password = TEST_PASSWORD): Promise<string> {
  const response = await request(await appInstance())
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return response.body.data.accessToken as string;
}

// Imported lazily so the environment is fixed before src/app.ts loads Prisma.
export async function appInstance() {
  const module = await import('../../src/app');
  return module.app;
}

export async function createMovie(options: { status?: 'NOW_SHOWING' | 'COMING_SOON' } = {}) {
  return prisma.movie.create({
    data: {
      title: unique('Movie'),
      description: 'A test movie used by the automated NEXTROW suite with a sufficiently long description.',
      language: ['English', 'Tamil'],
      genre: ['Sci-Fi', 'Thriller'],
      formats: ['2D', 'IMAX'],
      duration: 128,
      rating: 8.2,
      votes: '12.4K',
      releaseDate: parseDateOnly(addDaysISO(todayISO(), -3)),
      certification: 'UA',
      director: 'Test Director',
      cast: ['Test Actor'],
      status: options.status ?? 'NOW_SHOWING',
    },
  });
}

export async function createShowFixture(
  options: {
    movie?: Awaited<ReturnType<typeof createMovie>>;
    startTime?: string;
    dateOffset?: number;
  } = {},
) {
  const movie = options.movie ?? (await createMovie());
  const city = await prisma.city.create({
    data: { name: unique('Test City'), state: 'Test State' },
  });
  const theatre = await prisma.theatre.create({
    data: {
      name: unique('Test Theatre'),
      address: '1 Test Street, Test Area',
      area: 'Test Area',
      distanceKm: 2.5,
      cityId: city.id,
      facilities: ['Parking'],
      totalScreens: 1,
    },
  });
  const screen = await prisma.screen.create({
    data: { theatreId: theatre.id, screenName: 'Screen 1', totalSeats: 96 },
  });
  const layout = buildSeatLayout(96);
  await prisma.seat.createMany({
    data: layout.map((seat) => ({ screenId: screen.id, ...seat })),
  });
  const seats = await prisma.seat.findMany({
    where: { screenId: screen.id },
    orderBy: [{ rowLabel: 'asc' }, { seatNumber: 'asc' }],
  });

  const show = await prisma.show.create({
    data: {
      movieId: movie.id,
      theatreId: theatre.id,
      screenId: screen.id,
      showDate: parseDateOnly(addDaysISO(todayISO(), options.dateOffset ?? 1)),
      startTime: options.startTime ?? '19:45',
      endTime: '22:00',
      silverPrice: 14000,
      goldPrice: 18000,
      platinumPrice: 27000,
    },
  });
  await prisma.showSeat.createMany({
    data: seats.map((seat) => ({ showId: show.id, seatId: seat.id })),
  });

  const seatsByLabel = new Map(seats.map((seat) => [`${seat.rowLabel}${seat.seatNumber}`, seat]));

  return { movie, city, theatre, screen, show, seats, seatsByLabel };
}

export function seatId(fixture: Awaited<ReturnType<typeof createShowFixture>>, label: string): number {
  const seat = fixture.seatsByLabel.get(label);
  if (!seat) throw new Error(`Unknown seat label ${label}`);
  return seat.id;
}

export async function getSeatStatus(
  fixture: Awaited<ReturnType<typeof createShowFixture>>,
  label: string,
) {
  const id = seatId(fixture, label);
  const row = await prisma.showSeat.findUnique({
    where: { showId_seatId: { showId: fixture.show.id, seatId: id } },
  });
  return row;
}

/** Force a user's seat hold to look expired without waiting five minutes. */
export async function expireSeatHold(showId: number, seatIds: number[]) {
  await prisma.showSeat.updateMany({
    where: { showId, seatId: { in: seatIds } },
    data: { lockedUntil: new Date(Date.now() - 60_000) },
  });
}
