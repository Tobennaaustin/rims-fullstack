import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '@/shared/utils/logger';

/**
 * Establish the MongoDB connection. Uses Mongoose's built-in pooling.
 * A replica-set Atlas cluster is required for multi-document transactions
 * (used by the POS sale and stock-purchase flows).
 */
export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => logger.info('MongoDB connected'));
  mongoose.connection.on('error', (err) => logger.error('MongoDB error', err));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));

  await mongoose.connect(env.mongoUri, {
    autoIndex: !env.isProd, // build indexes automatically outside production
    serverSelectionTimeoutMS: 10_000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
