import dotenv from 'dotenv';

dotenv.config();

/** Read a required env var or throw at boot (fail fast). */
function required(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/** Read an optional env var with a default. */
function optional(key: string, fallback: string): string {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

function toInt(value: string, key: string): number {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) throw new Error(`Environment variable ${key} must be an integer`);
  return n;
}

function toFloat(value: string, key: string): number {
  const n = Number.parseFloat(value);
  if (Number.isNaN(n)) throw new Error(`Environment variable ${key} must be a number`);
  return n;
}

export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  isProd: optional('NODE_ENV', 'development') === 'production',
  port: toInt(optional('PORT', '5000'), 'PORT'),
  apiPrefix: optional('API_PREFIX', '/api/v1'),

  mongoUri: required('MONGODB_URI'),

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpiresIn: optional('JWT_ACCESS_EXPIRES_IN', '15m'),
    refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '7d'),
  },

  bcryptSaltRounds: toInt(optional('BCRYPT_SALT_ROUNDS', '12'), 'BCRYPT_SALT_ROUNDS'),

  maxLoginAttempts: toInt(optional('MAX_LOGIN_ATTEMPTS', '5'), 'MAX_LOGIN_ATTEMPTS'),
  lockTimeMinutes: toInt(optional('LOCK_TIME_MINUTES', '15'), 'LOCK_TIME_MINUTES'),

  clientOrigin: optional('CLIENT_ORIGIN', 'http://localhost:5173'),

  vatRate: toFloat(optional('VAT_RATE', '0.075'), 'VAT_RATE'),
  currency: optional('CURRENCY', 'NGN'),
} as const;
