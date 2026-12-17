import { Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service';
import { services } from '../database/schemas/services.schema';
import { salonConfig } from './salon.config';

@Injectable()
export class SalonService {
  constructor(private readonly database: DatabaseService) {}

  getDetails() {
    return salonConfig;
  }

  listServices() {
    return this.database.db
      .select({
        id: services.id,
        name: services.name,
        description: services.description,
        durationMinutes: services.durationMinutes,
        priceMinor: services.priceMinor,
        currency: services.currency,
      })
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.name), asc(services.id));
  }
}
