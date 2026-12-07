// MongoDB connection (Mongoose). The API keeps running while the database is
// unreachable and retries every 5 s; /api/v1/health reports the state.
import mongoose from 'mongoose';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

mongoose.set('strictQuery', true); // ignore unknown fields in filters
mongoose.set('sanitizeFilter', true); // treat user objects like {$gt: ''} as plain values
// while the database is down, wait at most 3 s before answering 503 (default 10 s)
mongoose.set('bufferTimeoutMS', 3000);

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];
export const dbState = () => STATES[mongoose.connection.readyState] ?? 'unknown';

let retryTimer = null;
let stopping = false;
let wasConnected = false;

export async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri, {
      ...config.mongoOptions,
      serverSelectionTimeoutMS: 5000,
      // build the indexes declared in the models (unique emails, slugs, TTLs) on boot,
      // also in production: the collections are small and a missing unique index is worse
      autoIndex: true,
    });
    wasConnected = true;
    logger.info(`MongoDB connected (database "${mongoose.connection.name}")`);
  } catch (err) {
    logger.error({ err: err.message }, 'MongoDB connection failed — retrying in 5 s');
    if (!stopping) retryTimer = setTimeout(connectDB, 5000);
  }
}

mongoose.connection.on('disconnected', () => {
  if (!stopping && wasConnected) logger.warn('MongoDB disconnected (Mongoose reconnects automatically)');
});

export async function disconnectDB() {
  stopping = true;
  clearTimeout(retryTimer);
  await mongoose.disconnect();
}
