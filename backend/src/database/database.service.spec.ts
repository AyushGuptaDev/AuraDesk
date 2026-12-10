import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from './database.service';

describe('database lifecycle', () => {
  it('closes its real connection pool when Nest shuts down', async () => {
    const module = await Test.createTestingModule({
      providers: [
        DatabaseService,
        {
          provide: ConfigService,
          useValue: new ConfigService({
            DATABASE_URL:
              'postgresql://example:example@127.0.0.1:5432/auradesk_test',
          }),
        },
      ],
    }).compile();
    const app = module.createNestApplication();
    await app.init();
    const pool = module.get(DatabaseService).db.$client;
    try {
      expect(pool.ended).toBe(false);
    } finally {
      await app.close();
    }
    expect(pool.ended).toBe(true);
  });
});
