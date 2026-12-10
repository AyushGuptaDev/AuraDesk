import { validateEnvironment } from './environment';

describe('environment validation', () => {
  const url = 'postgresql://example:example@localhost:5432/auradesk';
  const secret = 'local-test-jwt-secret-with-at-least-32-bytes';

  it('accepts a PostgreSQL URL and defaults the API port', () => {
    expect(
      validateEnvironment({ DATABASE_URL: url, JWT_SECRET: secret }),
    ).toMatchObject({
      DATABASE_URL: url,
      JWT_SECRET: secret,
      PORT: 3000,
    });
  });

  it('accepts a postgres URL and explicit port', () => {
    expect(
      validateEnvironment({
        DATABASE_URL: 'postgres://example:example@localhost/auradesk',
        JWT_SECRET: secret,
        PORT: '4000',
      }).PORT,
    ).toBe(4000);
  });

  it.each([undefined, '', 'invalid', 'https://localhost/db', 'postgresql://'])(
    'rejects invalid DATABASE_URL: %s',
    (DATABASE_URL) => {
      expect(() => validateEnvironment({ DATABASE_URL })).toThrow(
        /DATABASE_URL/,
      );
    },
  );

  it('does not expose credentials when reporting an invalid URL', () => {
    expect(() =>
      validateEnvironment({
        DATABASE_URL: 'https://user:private-password@host/db',
      }),
    ).toThrow('DATABASE_URL must be a valid PostgreSQL connection URL');
  });

  it.each(['0', '65536', '3.5', 'abc', '', ' '])(
    'rejects invalid API port: %s',
    (PORT) => {
      expect(() =>
        validateEnvironment({ DATABASE_URL: url, JWT_SECRET: secret, PORT }),
      ).toThrow(/PORT/);
    },
  );
});
