import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';

async function main() {
  await connectDatabase();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`NEXTROW API listening on http://localhost:${env.PORT}`);
    // eslint-disable-next-line no-console
    console.log(`Swagger docs: http://localhost:${env.PORT}/api/docs`);
    // eslint-disable-next-line no-console
    console.log(`Payment provider: ${env.razorpayEnabled ? 'Razorpay (test credentials)' : 'mock'}`);
  });

  const shutdown = async (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
