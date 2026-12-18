import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  port: number;
  mongodbUri: string;
  nodeEnv: string;
}

const requiredVars = ['PORT', 'MONGODB_URI'] as const;

function loadEnv(): EnvConfig {
  const missing = requiredVars.filter((key) => {
    const value = process.env[key];
    return !value || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Check your .env file against .env.example.'
    );
  }

  const parsedPort = Number(process.env.PORT);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
    throw new Error(
      `Invalid PORT value "${process.env.PORT}". Expected an integer between 1 and 65535.`
    );
  }

  return Object.freeze({
    port: parsedPort,
    mongodbUri: process.env.MONGODB_URI!.trim(),
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
  });
}

export const env: EnvConfig = loadEnv();
