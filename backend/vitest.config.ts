import { defineConfig } from 'vitest/config';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@127.0.0.1:5432/movie_booking_test?schema=public';

// Environment must be in place before src/config/env.ts (and therefore Prisma)
// is imported by any test module. Forks inherit these values.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret-for-nextrow-suite-at-least-32-chars';
process.env.MAX_SEATS_PER_BOOKING = '8';
process.env.SEAT_LOCK_MINUTES = '5';
process.env.CONVENIENCE_FEE_PER_SEAT_PAISE = '3000';
process.env.GST_PERCENT = '18';
process.env.BOOKING_PAYMENT_WINDOW_MINUTES = '10';
process.env.RAZORPAY_KEY_ID = '';
process.env.RAZORPAY_KEY_SECRET = '';
process.env.RAZORPAY_WEBHOOK_SECRET = '';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['tests/**/*.test.ts'],
    globalSetup: ['./tests/global-setup.ts'],
    setupFiles: ['./tests/setup.ts'],
    // A single PostgreSQL database is shared by every test file, so run files
    // sequentially to keep fixtures and concurrency assertions deterministic.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
