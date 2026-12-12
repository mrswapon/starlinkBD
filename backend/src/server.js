// Entry point: start HTTP, connect MongoDB (with retry), shut down cleanly.
import { config } from './config/env.js';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './utils/logger.js';
import { closeMail } from './services/mailer.js';
import { idle as deliveriesIdle } from './services/delivery.js';
import { captureError, flushErrors } from './services/monitor.js';

const app = createApp();
const server = app.listen(config.port, config.host, () => {
  logger.info(`API ready on http://${config.host ?? 'localhost'}:${config.port}/api/v1 (${config.env})`);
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
    // let emails / SMS that are being sent finish (max ~8 s, see the force timer)
    await Promise.race([deliveriesIdle(), new Promise((r) => setTimeout(r, 8000))]);
    await disconnectDB().catch(() => {});
    closeMail();
    clearTimeout(force);
    process.exit(0);
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled promise rejection');
  captureError(err);
});
process.on('uncaughtException', async (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  captureError(err);
  await flushErrors(); // send it to Sentry before exiting (max 2 s)
  process.exit(1);
});
