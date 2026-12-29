// Error monitoring (backend.md Step 12). With SENTRY_DSN set, unexpected errors
// (5xx, crashes, unhandled promises) are sent to Sentry; otherwise only logged.
// Sent: the error, the method + path. Never sent: cookies, request bodies, IPs.
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

let Sentry = null;

if (config.sentryDsn && !config.isTest) {
  try {
    Sentry = await import('@sentry/node');
    Sentry.init({
      dsn: config.sentryDsn,
      environment: config.env,
      sendDefaultPii: false, // no IPs, cookies or user data
      tracesSampleRate: 0, // errors only (free tier friendly)
      beforeSend(event) {
        if (event.request) {
          delete event.request.cookies;
          delete event.request.data;
          delete event.request.query_string;
          if (event.request.headers) event.request.headers = { 'user-agent': event.request.headers['user-agent'] };
        }
        return event;
      },
    });
    logger.info('Error monitoring on (Sentry)');
  } catch (err) {
    Sentry = null;
    logger.warn({ err: err.message }, 'Sentry could not start — errors are only logged');
  }
}

export function captureError(err, req) {
  if (!Sentry) return;
  Sentry.withScope((scope) => {
    if (req) scope.setTag('route', `${req.method} ${req.baseUrl ?? ''}${req.route?.path ?? req.path ?? ''}`);
    Sentry.captureException(err);
  });
}

export async function flushErrors() {
  if (Sentry) await Sentry.flush(2000).catch(() => {});
}
