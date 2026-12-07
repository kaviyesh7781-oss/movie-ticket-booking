import { z } from 'zod';
import { env } from '../config/env';

export const seatIdsSchema = z
  .array(z.coerce.number().int().positive())
  .min(1, 'Select at least one seat')
  .max(env.MAX_SEATS_PER_BOOKING, `You can select at most ${env.MAX_SEATS_PER_BOOKING} seats`)
  .refine((ids) => new Set(ids).size === ids.length, 'Duplicate seat ids are not allowed');

export const showIdSchema = z.object({
  showId: z.coerce.number().int().positive(),
});

export const lockSeatsSchema = z.object({
  seatIds: seatIdsSchema,
});

export const createBookingSchema = z.object({
  showId: z.coerce.number().int().positive(),
  seatIds: seatIdsSchema,
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(250).optional(),
});

export const createOrderSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
});

export const verifyPaymentSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  gatewayOrderId: z.string().trim().min(3),
  gatewayPaymentId: z.string().trim().min(3).optional(),
  signature: z.string().trim().min(3).optional(),
  paymentMethod: z.string().trim().max(50).optional(),
});

export const paymentIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const bookingListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
