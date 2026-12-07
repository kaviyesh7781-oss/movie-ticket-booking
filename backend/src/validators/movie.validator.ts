import { z } from 'zod';

const movieBodyBase = {
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(10).max(4000),
  posterUrl: z.string().url().optional().nullable().or(z.literal('')),
  bannerUrl: z.string().url().optional().nullable().or(z.literal('')),
  posterTheme: z.record(z.unknown()).optional().nullable(),
  language: z.array(z.string().trim().min(1)).min(1),
  genre: z.array(z.string().trim().min(1)).min(1),
  formats: z.array(z.string().trim().min(1)).optional(),
  duration: z.coerce.number().int().min(1).max(600),
  rating: z.coerce.number().min(0).max(10),
  votes: z.string().trim().max(20).optional().nullable(),
  releaseDate: z.coerce.date(),
  certification: z.string().trim().min(1).max(10),
  director: z.string().trim().max(120).optional().nullable(),
  cast: z.array(z.string().trim().min(1)).optional(),
  status: z.enum(['NOW_SHOWING', 'COMING_SOON']).optional(),
  isActive: z.boolean().optional(),
};

export const createMovieSchema = z.object(movieBodyBase);
export const updateMovieSchema = z.object(movieBodyBase).partial();

export const movieListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(100).optional(),
  query: z.string().trim().max(100).optional(),
  genre: z.string().trim().max(40).optional(),
  language: z.string().trim().max(40).optional(),
  status: z.enum(['NOW_SHOWING', 'COMING_SOON']).optional(),
  cityId: z.coerce.number().int().positive().optional(),
});

export const movieSearchQuerySchema = z.object({
  query: z.string().trim().min(1, 'Search query is required').max(100),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
