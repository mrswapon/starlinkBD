// Express app (no listening here, so tests can import it with supertest).
// Order matters: security headers → logging → body parsing → input checks →
// rate limit → routes → 404 → error handler.
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';
import { router } from './routes/index.js';
import { sanitize } from './middlewares/sanitize.js';
import { jsonOnly } from './middlewares/jsonOnly.js';
import { apiLimiter } from './middlewares/rateLimiter.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy); // real visitor IP behind Next.js / Nginx
  app.set('query parser', 'simple'); // ?a[b]=c stays a string, no nested objects

  // API only returns JSON: the strictest headers (no scripts, no framing)
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    })
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
      // keep request logs short: no headers (they hold cookies)
      serializers: {
        req: (req) => ({ method: req.method, url: req.url }),
        res: (res) => ({ status: res.statusCode }),
      },
      customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    })
  );

  app.use(jsonOnly);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitize);

  // Responses from the API are never cached by browsers or proxies
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', apiLimiter);
  app.use('/api/v1', router);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
