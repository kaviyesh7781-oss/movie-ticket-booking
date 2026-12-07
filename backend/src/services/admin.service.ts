import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError, paginationMeta } from '../utils/apiResponse';
import { addMinutesToTime, parseDateOnly, todayISO } from '../utils/dates';
import { bookingDto, movieDto, theatreDto, dateOnly } from '../utils/mappers';
import { buildSeatLayout } from '../utils/seatLayout';
import { releaseExpiredSeatLocks } from '../utils/seatMaintenance';

type MovieInput = Prisma.MovieUncheckedCreateInput;
type MovieUpdateInput = Prisma.MovieUncheckedUpdateInput;

export const adminService = {
  async createMovie(input: Omit<MovieInput, 'id' | 'createdAt' | 'updatedAt'>) {
    const movie = await prisma.movie.create({ data: input });
    return movieDto(movie);
  },

  async updateMovie(id: number, input: MovieUpdateInput) {
    const existing = await prisma.movie.findUnique({ where: { id } });
    if (!existing) throw ApiError.notFound('Movie not found.', 'MOVIE_NOT_FOUND');
    const movie = await prisma.movie.update({ where: { id }, data: input });
    return movieDto(movie);
  },

  async deleteMovie(id: number) {
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: { shows: { select: { _count: { select: { bookings: true } } } } },
    });
    if (!movie) throw ApiError.notFound('Movie not found.', 'MOVIE_NOT_FOUND');

    const bookingCount = movie.shows.reduce((total, show) => total + show._count.bookings, 0);
    // Safe deactivation only — never cascade-delete a movie with booking history.
    await prisma.movie.update({
      where: { id },
      data: { isActive: false, status: 'COMING_SOON' },
    });

    return {
      deleted: false,
      deactivated: true,
      hadBookings: bookingCount > 0,
      message:
        bookingCount > 0
          ? 'Movie has bookings; it was deactivated instead of deleted.'
          : 'Movie deactivated. Historical records remain intact.',
    };
  },

  async createTheatre(input: {
    name: string;
    address: string;
    area?: string;
    distanceKm?: number;
    cityId: number;
    facilities?: string[];
    screens?: Array<{ screenName: string; totalSeats: number }>;
  }) {
    const city = await prisma.city.findFirst({ where: { id: input.cityId, isActive: true } });
    if (!city) throw ApiError.notFound('City not found.', 'CITY_NOT_FOUND');

    const screens =
      input.screens && input.screens.length > 0
        ? input.screens
        : [{ screenName: 'Screen 1', totalSeats: 96 }];

    const theatre = await prisma.$transaction(async (tx) => {
      const created = await tx.theatre.create({
        data: {
          name: input.name,
          address: input.address,
          area: input.area,
          distanceKm: input.distanceKm ?? 0,
          cityId: input.cityId,
          facilities: input.facilities ?? [],
          totalScreens: screens.length,
        },
      });

      for (const screen of screens) {
        const createdScreen = await tx.screen.create({
          data: {
            theatreId: created.id,
            screenName: screen.screenName,
            totalSeats: screen.totalSeats,
          },
        });
        await tx.seat.createMany({
          data: buildSeatLayout(screen.totalSeats).map((seat) => ({
            screenId: createdScreen.id,
            ...seat,
          })),
        });
      }

      return tx.theatre.findUniqueOrThrow({
        where: { id: created.id },
        include: { city: true, screens: true },
      });
    });

    return theatreDto(theatre);
  },

  async createShow(input: {
    movieId: number;
    theatreId: number;
    screenId: number;
    showDate: Date;
    startTime: string;
    silverPrice: number;
    goldPrice: number;
    platinumPrice: number;
    status?: 'ACTIVE' | 'CANCELLED';
  }) {
    const [movie, theatre, screen] = await Promise.all([
      prisma.movie.findUnique({ where: { id: input.movieId } }),
      prisma.theatre.findUnique({ where: { id: input.theatreId } }),
      prisma.screen.findUnique({ where: { id: input.screenId } }),
    ]);

    if (!movie || !movie.isActive) throw ApiError.notFound('Movie not found.', 'MOVIE_NOT_FOUND');
    if (!theatre || !theatre.isActive) throw ApiError.notFound('Theatre not found.', 'THEATRE_NOT_FOUND');
    if (!screen) throw ApiError.notFound('Screen not found.', 'SCREEN_NOT_FOUND');
    if (screen.theatreId !== theatre.id) {
      throw ApiError.badRequest('Screen does not belong to the selected theatre.', 'SCREEN_THEATRE_MISMATCH');
    }

    const showDate = new Date(input.showDate);
    showDate.setUTCHours(0, 0, 0, 0);

    const duplicate = await prisma.show.findFirst({
      where: {
        screenId: screen.id,
        showDate,
        startTime: input.startTime,
        status: 'ACTIVE',
      },
    });
    if (duplicate) {
      throw ApiError.conflict('A show already exists at this time on this screen.', 'SHOW_TIME_CONFLICT');
    }

    const seats = await prisma.seat.findMany({
      where: { screenId: screen.id, isActive: true },
      select: { id: true },
    });
    if (seats.length === 0) {
      throw ApiError.badRequest('This screen has no seats configured.', 'SCREEN_HAS_NO_SEATS');
    }

    const show = await prisma.$transaction(
      async (tx) => {
        const created = await tx.show.create({
          data: {
            movieId: movie.id,
            theatreId: theatre.id,
            screenId: screen.id,
            showDate,
            startTime: input.startTime,
            endTime: addMinutesToTime(input.startTime, movie.duration),
            silverPrice: input.silverPrice,
            goldPrice: input.goldPrice,
            platinumPrice: input.platinumPrice,
            status: input.status ?? 'ACTIVE',
          },
        });
        await tx.showSeat.createMany({
          data: seats.map((seat) => ({ showId: created.id, seatId: seat.id })),
        });
        return tx.show.findUniqueOrThrow({
          where: { id: created.id },
          include: { movie: true, screen: true, theatre: { include: { city: true } } },
        });
      },
      { timeout: 20000 },
    );

    return {
      id: show.id,
      movieId: show.movieId,
      movieTitle: show.movie.title,
      theatreId: show.theatreId,
      theatreName: show.theatre.name,
      screenId: show.screenId,
      screenName: show.screen.screenName,
      showDate: dateOnly(show.showDate),
      startTime: show.startTime,
      endTime: show.endTime,
      silverPrice: show.silverPrice / 100,
      goldPrice: show.goldPrice / 100,
      platinumPrice: show.platinumPrice / 100,
      status: show.status,
      seatsCreated: seats.length,
    };
  },

  async updateShow(
    id: number,
    input: {
      showDate?: Date;
      startTime?: string;
      silverPrice?: number;
      goldPrice?: number;
      platinumPrice?: number;
      status?: 'ACTIVE' | 'CANCELLED';
    },
  ) {
    const show = await prisma.show.findUnique({ where: { id }, include: { movie: true } });
    if (!show) throw ApiError.notFound('Show not found.', 'SHOW_NOT_FOUND');

    const showDate = input.showDate ? new Date(input.showDate) : show.showDate;
    showDate.setUTCHours(0, 0, 0, 0);
    const startTime = input.startTime ?? show.startTime;

    if (input.showDate || input.startTime) {
      const duplicate = await prisma.show.findFirst({
        where: {
          screenId: show.screenId,
          showDate,
          startTime,
          status: 'ACTIVE',
          id: { not: id },
        },
      });
      if (duplicate) {
        throw ApiError.conflict('Another show already exists at this time.', 'SHOW_TIME_CONFLICT');
      }
    }

    const updated = await prisma.show.update({
      where: { id },
      data: {
        showDate,
        startTime,
        endTime: addMinutesToTime(startTime, show.movie.duration),
        ...(input.silverPrice !== undefined ? { silverPrice: input.silverPrice } : {}),
        ...(input.goldPrice !== undefined ? { goldPrice: input.goldPrice } : {}),
        ...(input.platinumPrice !== undefined ? { platinumPrice: input.platinumPrice } : {}),
        ...(input.status ? { status: input.status } : {}),
      },
      include: { movie: true, screen: true, theatre: { include: { city: true } } },
    });

    if (input.status === 'CANCELLED') {
      await releaseExpiredSeatLocks(prisma, id);
      await prisma.showSeat.updateMany({
        where: { showId: id, status: 'LOCKED', bookingId: null },
        data: { status: 'AVAILABLE', lockedBy: null, lockedUntil: null },
      });
    }

    return {
      id: updated.id,
      showDate: dateOnly(updated.showDate),
      startTime: updated.startTime,
      endTime: updated.endTime,
      silverPrice: updated.silverPrice / 100,
      goldPrice: updated.goldPrice / 100,
      platinumPrice: updated.platinumPrice / 100,
      status: updated.status,
    };
  },

  async listBookings(filters: {
    page: number;
    limit: number;
    status?: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'FAILED';
    paymentStatus?: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
    userId?: number;
  }) {
    const where: Prisma.BookingWhereInput = {
      ...(filters.status ? { bookingStatus: filters.status } : {}),
      ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
    };

    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          seats: { include: { seat: true } },
          show: {
            include: { movie: true, screen: true, theatre: { include: { city: true } } },
          },
          payments: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return {
      items: bookings.map((booking) => ({
        ...bookingDto(booking),
        user: booking.user,
      })),
      pagination: paginationMeta(filters.page, filters.limit, total),
    };
  },

  async dashboard() {
    const startOfToday = parseDateOnly(todayISO());
    const [
      users,
      movies,
      theatres,
      upcomingShows,
      bookings,
      confirmed,
      cancelled,
      pending,
      revenue,
      tickets,
      recent,
    ] = await prisma.$transaction([
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.movie.count({ where: { isActive: true } }),
      prisma.theatre.count({ where: { isActive: true } }),
      prisma.show.count({ where: { status: 'ACTIVE', showDate: { gte: startOfToday } } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { bookingStatus: 'CONFIRMED' } }),
      prisma.booking.count({ where: { bookingStatus: 'CANCELLED' } }),
      prisma.booking.count({ where: { bookingStatus: 'PENDING' } }),
      prisma.booking.aggregate({
        where: { bookingStatus: 'CONFIRMED', paymentStatus: 'PAID' },
        _sum: { totalAmount: true },
      }),
      prisma.booking.aggregate({
        where: { bookingStatus: 'CONFIRMED', paymentStatus: 'PAID' },
        _sum: { numberOfSeats: true },
      }),
      prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          show: { include: { movie: true, theatre: true } },
        },
      }),
    ]);

    return {
      users,
      movies,
      theatres,
      upcomingShows,
      bookings: {
        total: bookings,
        confirmed,
        cancelled,
        pending,
      },
      revenue: {
        totalPaise: revenue._sum.totalAmount ?? 0,
        totalRupees: (revenue._sum.totalAmount ?? 0) / 100,
      },
      ticketsSold: tickets._sum.numberOfSeats ?? 0,
      recentBookings: recent.map((booking) => ({
        id: booking.id,
        bookingReference: booking.bookingReference,
        user: booking.user,
        movie: booking.show.movie.title,
        theatre: booking.show.theatre.name,
        showDate: dateOnly(booking.show.showDate),
        startTime: booking.show.startTime,
        seats: booking.numberOfSeats,
        total: booking.totalAmount / 100,
        bookingStatus: booking.bookingStatus,
        paymentStatus: booking.paymentStatus,
        createdAt: booking.createdAt,
      })),
    };
  },
};
