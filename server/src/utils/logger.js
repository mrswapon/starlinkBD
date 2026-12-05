// App logger (pino, JSON lines). `npm run dev` pipes it through pino-pretty.
// Never log passwords, codes, tokens or cookies — they are redacted below as a safety net.
import pino from 'pino';
import { config } from '../config/env.js';

export const logger = pino({
  level: config.logLevel,
  redact: {
    paths: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]', '*.password', '*.code', '*.token'],
    censor: '[hidden]',
  },
});
