import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import EmbeddedPostgres from 'embedded-postgres';

const DATA_DIR = path.resolve(__dirname, '../.pgdata');
const PID_FILE = path.join(DATA_DIR, 'nextrow.pid');
const PORT = Number(process.env.EMBEDDED_PG_PORT ?? 5432);
const USER = 'postgres';
const PASSWORD = 'postgres';
const DATABASE = 'movie_booking';
const CONNECTION_STRING = `postgresql://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${DATABASE}?schema=public`;

function log(message: string) {
  // eslint-disable-next-line no-console
  console.log(`[db] ${message}`);
}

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

async function ensureDatabase(pg: EmbeddedPostgres) {
  const client = pg.getPgClient();
  await client.connect();
  try {
    const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [DATABASE]);
    if (result.rowCount === 0) {
      await pg.createDatabase(DATABASE);
      log(`created database "${DATABASE}"`);
    }
  } finally {
    await client.end();
  }
}

async function start() {
  if (await isPortOpen()) {
    log(`PostgreSQL is already listening on 127.0.0.1:${PORT}`);
    log(`DATABASE_URL=${CONNECTION_STRING}`);
    return;
  }

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    port: PORT,
    user: USER,
    password: PASSWORD,
    persistent: true,
    autoRehydrateSymlinks: true,
    onLog: (message) => {
      if (process.env.EMBEDDED_PG_LOG === 'true') log(String(message).trim());
    },
  });

  const initialised = fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'));
  if (!initialised) {
    log('initialising PostgreSQL cluster...');
    await pg.initialise();
  }

  log('starting PostgreSQL...');
  await pg.start();
  await ensureDatabase(pg);

  fs.writeFileSync(PID_FILE, String(process.pid));
  log(`ready on 127.0.0.1:${PORT} (database: ${DATABASE})`);
  log(`DATABASE_URL=${CONNECTION_STRING}`);
  log('Press Ctrl+C to stop.');

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    log('stopping PostgreSQL...');
    try {
      await pg.stop();
    } finally {
      try {
        fs.unlinkSync(PID_FILE);
      } catch {
        /* already removed */
      }
      process.exit(0);
    }
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  // Keep the process (and therefore the database) alive.
  setInterval(() => undefined, 60_000);
}

async function stop() {
  if (!fs.existsSync(PID_FILE)) {
    log('No PID file found. If a database is running, stop it with Ctrl+C in its terminal.');
    return;
  }
  const pid = Number(fs.readFileSync(PID_FILE, 'utf8'));
  try {
    process.kill(pid, 'SIGTERM');
    log(`sent SIGTERM to database process ${pid}`);
  } catch (error) {
    log(`process ${pid} was not running (${(error as Error).message})`);
  }
  try {
    fs.unlinkSync(PID_FILE);
  } catch {
    /* noop */
  }
}

async function status() {
  const open = await isPortOpen();
  if (open) {
    log(`running on 127.0.0.1:${PORT}`);
    log(`DATABASE_URL=${CONNECTION_STRING}`);
  } else {
    log('not running');
    process.exitCode = 1;
  }
}

const command = process.argv[2] ?? 'start';

(async () => {
  if (command === 'start') await start();
  else if (command === 'stop') await stop();
  else if (command === 'status') await status();
  else {
    log(`Unknown command "${command}". Use start | stop | status.`);
    process.exitCode = 1;
  }
})().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[db] failed:', (error as Error)?.stack ?? error);
  process.exitCode = 1;
});
