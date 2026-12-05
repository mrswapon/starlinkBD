import { defineConfig } from 'vitest/config';

// Database tests start their own in-memory MongoDB (mongodb-memory-server); SMTP is off.
export default defineConfig({
  test: {
    environment: 'node',
    env: { NODE_ENV: 'test', MONGO_URI: 'mongodb://127.0.0.1:27017/starlinkbd-test', SMTP_HOST: '', JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret-0123', OTP_SECRET: 'test-otp-secret-0123', ADMIN_LOGIN_OTP: 'true', ADMIN_PATH: 'test-admin-path' },
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
