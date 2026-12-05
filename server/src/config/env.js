// Loads .env and validates every variable with Zod. The server refuses to start
// with a missing or invalid value, so mistakes show up immediately, not at runtime.
// Add new variables here as later steps need them (see backend.md §12).
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  APP_URL: z.url().default('http://localhost:3000'),
  // Express sits behind the Next.js rewrite (and Nginx in production): trust that
  // proxy so rate limits see the visitor's IP. 'loopback' = proxy on the same machine.
  TRUST_PROXY: z.string().default('loopback'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('\n✖ Invalid environment variables (check server/.env):');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

const env = parsed.data;

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  mongoUri: env.MONGO_URI,
  appUrl: env.APP_URL,
  trustProxy: env.TRUST_PROXY,
  logLevel: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
});
