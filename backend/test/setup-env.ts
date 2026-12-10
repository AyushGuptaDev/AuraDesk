// E2E tests replace the database boundary and never use local credentials.
process.env.DATABASE_URL =
  'postgresql://example:example@127.0.0.1:5432/auradesk_test';
process.env.PORT = '3000';
process.env.JWT_SECRET = 'local-e2e-jwt-secret-with-at-least-32-bytes';
