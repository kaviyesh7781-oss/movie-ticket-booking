import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { parseDateOnly, todayISO } from '../utils/dates';
import { showDto } from '../utils/mappers';

const SHOW_INCLUDE = {
  movie: true,
  screen: true,
  theatre: { include: { city: true } },
} as const;

async function availabilityByShow(showIds: number[]) {
  if (showIds.length === 0) return new Map<number, { total: number; booked: number }>();

  const grouped = await prisma.showSeat.groupBy({
    by: ['showId', 'status'],
    where: { showId: { in: showIds } },
    _count: { _all: true },
  });

  const map = new Map<number, { total: number; booked: number }>();
  for (const group of grouped) {
    const current = map.get(group.showId) ?? { total: 0, booked: 0 };
    current.total += group._count._all;
    if (group.status !== 'AVAILABLE') current.booked += group._count._all;
    map.set(group.showId, current);
  }
  return map;
}

export const showService = {
  async list(filters: {
    movieId?: number;
    cityId?: number;
    theatreId?: number;
    date?: string;
  }) {
    const showDate = parseDateOnly(filters.date ?? todayISO());
    const where: Prisma.ShowWhereInput = {
      status: 'ACTIVE',
      showDate,
      ...(filters.movieId ? { movieId: filters.movieId } : {}),
      ...(filters.theatreId ? { theatreId: filters.theatreId } : {}),
      ...(filters.cityId ? { theatre: { cityId: filters.cityId, isActive: true } } : {}),
    };

    const shows = await prisma.show.findMany({
      where,
      orderBy: [{ startTime: 'asc' }],
      include: SHOW_INCLUDE,
    });

    const availability = await availabilityByShow(shows.map((show) => show.id));
    return shows.map((show) => showDto(show, availability.get(show.id)));
  },

  async getById(id: number) {
    const show = await prisma.show.findUnique({ where: { id }, include: SHOW_INCLUDE });
    if (!show) throw ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');

    const availability = await availabilityByShow([id]);
    return showDto(show, availability.get(id));
  },
};
