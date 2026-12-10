import { resolve } from 'node:path';

// This path works from both src/config and compiled dist/config.
export const environmentFile = resolve(__dirname, '../../.env');

export interface Environment {
  DATABASE_URL: string;
  JWT_SECRET: string;
  PORT: number;
}

export function validateEnvironment(
  values: Record<string, unknown>,
): Record<string, unknown> & Environment {
  const databaseUrl = values.DATABASE_URL;
  try {
    if (typeof databaseUrl !== 'string' || databaseUrl.trim() === '') {
      throw new Error();
    }
    const parsed = new URL(databaseUrl);
    if (
      !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.pathname.length < 2
    ) {
      throw new Error();
    }
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
  }

  const port = values.PORT === undefined ? 3000 : Number(values.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const jwtSecret = values.JWT_SECRET;
  if (
    typeof jwtSecret !== 'string' ||
    jwtSecret.trim() === '' ||
    Buffer.byteLength(jwtSecret, 'utf8') < 32
  ) {
    throw new Error('JWT_SECRET must be at least 32 bytes long');
  }

  return {
    ...values,
    DATABASE_URL: databaseUrl,
    JWT_SECRET: jwtSecret,
    PORT: port,
  };
}
