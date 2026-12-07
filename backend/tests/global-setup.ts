import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const BACKEND_DIR = path.resolve(__dirname, '..');
const PORT = 5432;
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  `postgresql://postgres:postgres@127.0.0.1:${PORT}/movie_booking_test?schema=public`;

function isPortOpen(): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port: PORT });
    const done = (open: boolean) => {
      socket.destroy();
      resolve(open);
    };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.setTimeout(1500, () => done(false));
  });
}

async function waitForPort(timeoutMs: number): Promise<boolean> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await isPortOpen()) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function ensurePostgres(): Promise<void> {
  if (await isPortOpen()) return;

  console.log('[tests] PostgreSQL is not running; starting the embedded database...');
  const child = spawn('npx', ['tsx', 'scripts/db.ts', 'start'], {
    cwd: BACKEND_DIR,
    detached: true,
    stdio: 'ignore',
    env: process.env,
  });
  child.unref();

  if (!(await waitForPort(45_000))) {
    throw new Error(
      'Could not start PostgreSQL on 127.0.0.1:5432. Run "npm run db:start" and retry.',
    );
  }
}

function pushSchema(): void {
  console.log('[tests] Applying Prisma schema to the test database...');
  const result = spawnSync(
    'npx',
    ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'],
    {
      cwd: BACKEND_DIR,
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
      encoding: 'utf8',
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `prisma db push failed for the test database.\n${result.stdout ?? ''}\n${result.stderr ?? ''}`,
    );
  }
}

async function truncateAll(): Promise<void> {
  const prisma = new PrismaClient({ datasources: { db: { url: TEST_DATABASE_URL } } });
  try {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "Payment", "BookingSeat", "ShowSeat", "Booking", "Show", "Seat", "Screen", "Theatre", "City", "Movie", "User" RESTART IDENTITY CASCADE;',
    );
  } finally {
    await prisma.$disconnect();
  }
}

export default async function setup(): Promise<void> {
  await ensurePostgres();
  pushSchema();
  await truncateAll();
}

export const TEST_DB_URL = TEST_DATABASE_URL;
