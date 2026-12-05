// Entry point: start HTTP, connect MongoDB (with retry), shut down cleanly.
import { config } from './config/env.js';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { closeMail } from './utils/mailer.js';

const app = createApp();
const server = app.listen(config.port, () => {
  logger.info(`API ready on http://localhost:${config.port}/api/v1 (${config.env})`);
});
connectDB();

// Ctrl+C / host restart: stop taking requests, finish open ones, close the DB.
let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  logger.info(`${signal} received, shutting down`);
  const force = setTimeout(() => process.exit(1), 10_000).unref();
  server.close(async () => {
    await disconnectDB().catch(() => {});
    closeMail();
    clearTimeout(force);
    process.exit(0);
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (err) => logger.error({ err }, 'Unhandled promise rejection'));
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  process.exit(1);
});
