import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { environmentFile, validateEnvironment } from './src/config/environment';

config({ path: environmentFile });
const environment = validateEnvironment(process.env);

export default defineConfig({
  schema: './src/database/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: environment.DATABASE_URL },
});
