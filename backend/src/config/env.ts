import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanString = z
  .string()
  .optional()
  .transform((value) => value === 'true' || value === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .default('development-only-secret-change-me-please-32chars'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().optional(),
  SEAT_LOCK_MINUTES: z.coerce.number().int().min(1).max(30).default(5),
  MAX_SEATS_PER_BOOKING: z.coerce.number().int().min(1).max(10).default(8),
  CONVENIENCE_FEE_PER_SEAT_PAISE: z.coerce.number().int().min(0).default(3000),
  GST_PERCENT: z.coerce.number().min(0).max(100).default(18),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  PAYMENT_CURRENCY: z.string().default('INR'),
  MOCK_PAYMENT_CONFIRM: booleanString,
  BOOKING_PAYMENT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

const raw = parsed.data;

if (raw.NODE_ENV === 'production' && raw.JWT_SECRET.startsWith('development-only')) {
  throw new Error('JWT_SECRET must be explicitly configured in production');
}

const corsOrigins = (raw.CORS_ORIGINS ?? raw.FRONTEND_URL)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  corsOrigins,
  razorpayEnabled: Boolean(raw.RAZORPAY_KEY_ID && raw.RAZORPAY_KEY_SECRET),
  seatLockMs: raw.SEAT_LOCK_MINUTES * 60 * 1000,
  paymentWindowMs: raw.BOOKING_PAYMENT_WINDOW_MINUTES * 60 * 1000,
  gstRate: raw.GST_PERCENT / 100,
};

export type Env = typeof env;
