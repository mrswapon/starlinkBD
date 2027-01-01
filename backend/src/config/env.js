// Loads .env and validates every variable with Zod. The server refuses to start
// with a missing or invalid value, so mistakes show up immediately, not at runtime.
// Add new variables here as later steps need them (see backend.md §12).
import 'dotenv/config';
import { z } from 'zod';

// database name: MONGO_DB, else the path in MONGO_URI (…mongodb.net/<name>?…)
const dbName = (env) => env.MONGO_DB || (env.MONGO_URI.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/)?.[1] ?? '');

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  // Production behind Nginx: HOST=127.0.0.1 so the API can't be reached from outside. Empty = all interfaces.
  HOST: z.string().trim().default(''),
  MONGO_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  // Optional: use another database on the same cluster, e.g. MONGO_DB=starlinkbd_test for
  // browser tests (`npm run dev:test`). Overrides the name in MONGO_URI.
  MONGO_DB: z.union([z.literal(''), z.string().trim().regex(/^[A-Za-z0-9_-]{1,38}$/, 'letters, numbers, - or _')]).default(''),
  APP_URL: z.url().default('http://localhost:3000'),
  // Express sits behind the Next.js rewrite (and Nginx in production): trust that
  // proxy so rate limits see the visitor's IP. 'loopback' = proxy on the same machine.
  TRUST_PROXY: z.string().default('loopback'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // ── Email (SMTP) — account OTP codes, order emails, team alerts ──────────
  // Empty SMTP_HOST in development = emails are printed in the server log instead.
  SMTP_HOST: z.string().trim().default(''),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  // true = TLS from the start (port 465). false = STARTTLS upgrade (port 587/25).
  SMTP_SECURE: bool.default('false'),
  SMTP_USER: z.string().trim().default(''),
  SMTP_PASS: z.string().default(''),
  // "Name <address>" — the address must belong to the SMTP account / verified domain
  MAIL_FROM: z.string().trim().default(''),
  MAIL_REPLY_TO: z.union([z.literal(''), z.email()]).default(''),

  // ── Sign-in (Step 5) ─────────────────────────────────────────────────────
  JWT_ACCESS_SECRET: z.string().min(32, 'use 32+ random characters (see .env.example)'),
  OTP_SECRET: z.string().min(16, 'use 16+ random characters (see .env.example)'),
  ADMIN_LOGIN_OTP: bool.default('true'),
  // secret admin path (same as website/.env.local and admin/.env.local) — for invite links in emails
  ADMIN_PATH: z.string().trim().regex(/^[A-Za-z0-9_-]{6,64}$/, 'letters, numbers, - or _ (6–64), same as website/.env.local').optional(),
  // Admin on its own domain (https://admin.yourdomain.com): links in emails use this address.
  // Empty = the admin is at APP_URL/<ADMIN_PATH>.
  ADMIN_URL: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),

  // ── Image uploads (Step 6) — Cloudinary → Settings → API Keys ───────────
  // Empty = image uploads are switched off (everything else works).
  CLOUDINARY_CLOUD_NAME: z.string().trim().default(''),
  CLOUDINARY_API_KEY: z.string().trim().default(''),
  CLOUDINARY_API_SECRET: z.string().trim().default(''),
  // Top folder for uploads. Tests use their own (starlinkbd-test), so they can never delete live photos.
  CLOUDINARY_FOLDER: z.string().trim().regex(/^[a-z0-9_-]{1,40}$/, 'lowercase letters, numbers, - or _').default('starlinkbd'),

  // ── Error monitoring (Step 12) — sentry.io → Project → Client Keys (DSN). Empty = off.
  SENTRY_DSN: z.union([z.literal(''), z.url()]).default(''),

  // ── SMS (Step 10) — Bangladeshi gateway. Empty = SMS off. 'log' = print instead of sending.
  SMS_PROVIDER: z.enum(['', 'log', 'bulksmsbd', 'sslwireless']).default(''),
  SMS_API_KEY: z.string().trim().default(''),
  SMS_SENDER_ID: z.string().trim().default(''),
  // also text customers when their order is confirmed / cancelled (costs money per SMS)
  CUSTOMER_SMS: bool.default('false'),
}).superRefine((env, ctx) => {
  const need = (key, message) => ctx.addIssue({ code: 'custom', path: [key], message });
  // In production every SMTP setting is required (OTP codes must arrive)
  if (env.NODE_ENV === 'production') {
    if (!env.SMTP_HOST) need('SMTP_HOST', 'required in production');
    if (!env.SMTP_USER) need('SMTP_USER', 'required in production');
    if (!env.SMTP_PASS) need('SMTP_PASS', 'required in production');
    if (!env.MAIL_FROM) need('MAIL_FROM', 'required in production');
  }
  if (env.NODE_ENV === 'production') {
    if (!env.ADMIN_LOGIN_OTP) need('ADMIN_LOGIN_OTP', 'must be true in production');
    if (!env.APP_URL.startsWith('https://')) need('APP_URL', 'must be https://… in production (links in emails)');
    if (!env.ADMIN_PATH && !env.ADMIN_URL) need('ADMIN_PATH', 'required in production (admin invite links), unless ADMIN_URL is set');
    if (env.ADMIN_URL && !env.ADMIN_URL.startsWith('https://')) need('ADMIN_URL', 'must be https://… in production (links in emails)');
    if (/_test$/.test(dbName(env))) need('MONGO_DB', 'a *_test database can not be used in production');
  }
  if (['bulksmsbd', 'sslwireless'].includes(env.SMS_PROVIDER) && (!env.SMS_API_KEY || !env.SMS_SENDER_ID)) {
    need('SMS_API_KEY', `SMS_PROVIDER=${env.SMS_PROVIDER} needs SMS_API_KEY and SMS_SENDER_ID`);
  }
  const cl = [env.CLOUDINARY_CLOUD_NAME, env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET];
  if (cl.some(Boolean) && !cl.every(Boolean)) need('CLOUDINARY_API_SECRET', 'set all three CLOUDINARY_* values (or none)');
  if (env.SMTP_HOST && !env.MAIL_FROM) need('MAIL_FROM', 'set it when SMTP_HOST is set, e.g. "StarlinkBD <no-reply@yourdomain.com>"');
  if (env.SMTP_HOST && env.SMTP_PORT === 465 && !env.SMTP_SECURE) need('SMTP_SECURE', 'port 465 needs SMTP_SECURE=true');
  if (env.SMTP_HOST && env.SMTP_PORT === 587 && env.SMTP_SECURE) need('SMTP_SECURE', 'port 587 needs SMTP_SECURE=false (STARTTLS)');
  if (env.MAIL_FROM && !/<[^\s@]+@[^\s@]+\.[^\s@]+>$|^[^\s@<>]+@[^\s@]+\.[^\s@]+$/.test(env.MAIL_FROM)) {
    need('MAIL_FROM', 'use "Name <address@domain>" or just address@domain');
  }
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('\n✖ Invalid environment variables (check backend/.env):');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

const env = parsed.data;
const noSlash = (url) => url.replace(/\/+$/, '');

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  host: env.HOST || undefined,
  mongoUri: env.MONGO_URI,
  // pass to mongoose.connect(); dbName only when MONGO_DB is set (else the URI decides)
  dbName: dbName(env),
  mongoOptions: Object.freeze(env.MONGO_DB ? { dbName: env.MONGO_DB } : {}),
  sentryDsn: env.SENTRY_DSN,
  appUrl: env.APP_URL,
  trustProxy: env.TRUST_PROXY,
  logLevel: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  auth: Object.freeze({
    accessSecret: env.JWT_ACCESS_SECRET,
    otpSecret: env.OTP_SECRET,
    adminLoginOtp: env.ADMIN_LOGIN_OTP,
    // base address of the admin dashboard, for links in emails ('' = not configured)
    adminUrl: noSlash(env.ADMIN_URL) || (env.ADMIN_PATH ? `${noSlash(env.APP_URL)}/${env.ADMIN_PATH}` : ''),
  }),
  cloudinary: Object.freeze({
    enabled: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
    folder: env.CLOUDINARY_FOLDER,
  }),
  sms: Object.freeze({
    provider: env.SMS_PROVIDER,
    apiKey: env.SMS_API_KEY,
    senderId: env.SMS_SENDER_ID,
    customerSms: env.CUSTOMER_SMS,
  }),
  mail: Object.freeze({
    enabled: Boolean(env.SMTP_HOST),
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.MAIL_FROM || 'StarlinkBD <no-reply@localhost>',
    replyTo: env.MAIL_REPLY_TO || undefined,
  }),
});
