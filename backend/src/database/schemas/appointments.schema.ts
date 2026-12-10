import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { services } from './services.schema';
import { users } from './users.schema';

export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
    startsAt: timestamp('starts_at', { withTimezone: true, mode: 'date' }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true, mode: 'date' }).notNull(),
    bookedDurationMinutes: integer('booked_duration_minutes').notNull(),
    bookedPriceMinor: integer('booked_price_minor').notNull(),
    status: varchar('status', { length: 20 }).default('confirmed').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('appointments_customer_start_idx').on(table.customerId, table.startsAt),
    index('appointments_service_start_idx').on(table.serviceId, table.startsAt),
    check('appointments_valid_interval', sql`${table.endsAt} > ${table.startsAt}`),
    check('appointments_duration_positive', sql`${table.bookedDurationMinutes} > 0`),
    check('appointments_price_nonnegative', sql`${table.bookedPriceMinor} >= 0`),
  ],
);
