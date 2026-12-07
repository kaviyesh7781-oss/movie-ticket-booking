import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { cityDto, theatreDto } from '../utils/mappers';
import { parseDateOnly, todayISO } from '../utils/dates';

export const cityService = {
  async list() {
    const cities = await prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { theatres: { where: { isActive: true } } } },
      },
    });
    return cities.map(cityDto);
  },
};

export const theatreService = {
  async list(filters: { cityId?: number; movieId?: number; date?: string }) {
    const where: Prisma.TheatreWhereInput = {
      isActive: true,
      ...(filters.cityId ? { cityId: filters.cityId } : {}),
    };

    if (filters.movieId) {
      const showDate = parseDateOnly(filters.date ?? todayISO());
      where.shows = {
        some: {
          movieId: filters.movieId,
          status: 'ACTIVE',
          showDate,
        },
      };
    }

    const theatres = await prisma.theatre.findMany({
      where,
      orderBy: [{ name: 'asc' }],
      include: {
        city: true,
        screens: { orderBy: { screenName: 'asc' } },
      },
    });

    return theatres.map(theatreDto);
  },

  async getById(id: number) {
    const theatre = await prisma.theatre.findFirst({
      where: { id, isActive: true },
      include: {
        city: true,
        screens: {
          orderBy: { screenName: 'asc' },
          include: { _count: { select: { seats: { where: { isActive: true } } } } },
        },
      },
    });
    if (!theatre) throw ApiError.notFound('Theatre not found.', 'THEATRE_NOT_FOUND');

    const upcomingShows = await prisma.show.findMany({
      where: { theatreId: id, status: 'ACTIVE', showDate: { gte: parseDateOnly(todayISO()) } },
      orderBy: [{ showDate: 'asc' }, { startTime: 'asc' }],
      take: 20,
      include: {
        movie: true,
        theatre: { include: { city: true } },
        screen: true,
      },
    });

    return {
      ...theatreDto({
        ...theatre,
        screens: theatre.screens.map((screen) => ({
          ...screen,
          totalSeats: screen._count?.seats ?? screen.totalSeats,
        })),
      }),
      upcomingShowCount: upcomingShows.length,
      upcomingShows: upcomingShows.map((show) => ({
        id: show.id,
        movieId: show.movieId,
        movieTitle: show.movie.title,
        showDate: show.showDate.toISOString().slice(0, 10),
        startTime: show.startTime,
        prices: {
          silver: show.silverPrice / 100,
          gold: show.goldPrice / 100,
          platinum: show.platinumPrice / 100,
        },
      })),
    };
  },
};
