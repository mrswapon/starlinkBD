import { defineConfig } from 'vitest/config';

// Tests never need a real database for these checks; later steps use mongodb-memory-server.
export default defineConfig({
  test: {
    environment: 'node',
    env: { NODE_ENV: 'test', MONGO_URI: 'mongodb://127.0.0.1:27017/starlinkbd-test' },
  },
});
