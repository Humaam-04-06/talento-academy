import mongoose from 'mongoose';
import { env } from './env';

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on('connected', () => {
    console.log(`[db] MongoDB connected (${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name})`);
  });

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });

  listenersRegistered = true;
}

export async function connectDB(): Promise<void> {
  registerConnectionListeners();
  console.log('[db] Attempting MongoDB connection...');
  await mongoose.connect(env.mongodbUri);
}
