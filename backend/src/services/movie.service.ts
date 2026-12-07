import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError, paginationMeta } from '../utils/apiResponse';
import { movieDto } from '../utils/mappers';

interface MovieListFilters {
  page: number;
  limit: number;
  search?: string;
  query?: string;
  genre?: string;
  language?: string;
  status?: 'NOW_SHOWING' | 'COMING_SOON';
  cityId?: number;
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/([-\s])/)
    .map((part) => (part.length > 1 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join('');
}

function textVariants(value: string): string[] {
  return [...new Set([value, value.toUpperCase(), value.toLowerCase(), titleCase(value)])];
}

function buildWhere(filters: MovieListFilters): Prisma.MovieWhereInput {
  const and: Prisma.MovieWhereInput[] = [{ isActive: true }];
  if (filters.status) and.push({ status: filters.status });

  if (filters.genre) {
    and.push({ OR: textVariants(filters.genre).map((genre) => ({ genre: { has: genre } })) });
  }
  if (filters.language) {
    and.push({
      OR: textVariants(filters.language).map((language) => ({ language: { has: language } })),
    });
  }
  if (filters.cityId) {
    and.push({
      shows: {
        some: { status: 'ACTIVE', theatre: { cityId: filters.cityId, isActive: true } },
      },
    });
  }

  const term = (filters.search ?? filters.query)?.trim();
  if (term) {
    and.push({
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ],
    });
  }

  return { AND: and };
}

export const movieService = {
  async list(filters: MovieListFilters) {
    const where = buildWhere(filters);
    const [movies, total] = await prisma.$transaction([
      prisma.movie.findMany({
        where,
        orderBy: [{ status: 'asc' }, { releaseDate: 'desc' }, { id: 'asc' }],
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.movie.count({ where }),
    ]);

    return {
      items: movies.map(movieDto),
      pagination: paginationMeta(filters.page, filters.limit, total),
    };
  },

  async search(query: string, page: number, limit: number) {
    return this.list({ page, limit, query });
  },

  async nowShowing(page: number, limit: number, cityId?: number) {
    return this.list({ page, limit, status: 'NOW_SHOWING', cityId });
  },

  async comingSoon(page: number, limit: number) {
    return this.list({ page, limit, status: 'COMING_SOON' });
  },

  async getById(id: number) {
    const movie = await prisma.movie.findFirst({ where: { id, isActive: true } });
    if (!movie) throw ApiError.notFound('Movie not found.', 'MOVIE_NOT_FOUND');
    return movieDto(movie);
  },
};
