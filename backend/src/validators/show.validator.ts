import { z } from 'zod';

export const showListQuerySchema = z.object({
  movieId: z.coerce.number().int().positive().optional(),
  cityId: z.coerce.number().int().positive().optional(),
  theatreId: z.coerce.number().int().positive().optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
});

export const theatreListQuerySchema = z.object({
  cityId: z.coerce.number().int().positive().optional(),
  movieId: z.coerce.number().int().positive().optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
});

export const createTheatreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(5).max(400),
  area: z.string().trim().max(120).optional(),
  distanceKm: z.coerce.number().min(0).max(500).optional(),
  cityId: z.coerce.number().int().positive(),
  facilities: z.array(z.string().trim().min(1)).optional(),
  screens: z
    .array(
      z.object({
        screenName: z.string().trim().min(1).max(80),
        totalSeats: z.coerce.number().int().min(1).max(500).default(96),
      }),
    )
    .optional(),
});

export const createShowSchema = z.object({
  movieId: z.coerce.number().int().positive(),
  theatreId: z.coerce.number().int().positive(),
  screenId: z.coerce.number().int().positive(),
  showDate: z.coerce.date(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'startTime must be HH:mm'),
  silverPrice: z.coerce.number().int().min(0).max(100000),
  goldPrice: z.coerce.number().int().min(0).max(100000),
  platinumPrice: z.coerce.number().int().min(0).max(100000),
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
});

export const updateShowSchema = z
  .object({
    showDate: z.coerce.date().optional(),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'startTime must be HH:mm')
      .optional(),
    silverPrice: z.coerce.number().int().min(0).max(100000).optional(),
    goldPrice: z.coerce.number().int().min(0).max(100000).optional(),
    platinumPrice: z.coerce.number().int().min(0).max(100000).optional(),
    status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

export const adminBookingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'FAILED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  userId: z.coerce.number().int().positive().optional(),
});
