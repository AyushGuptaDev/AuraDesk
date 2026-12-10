import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, timestamp, uuid, varchar, integer, text } from 'drizzle-orm/pg-core';

export const services = pgTable(
  'services',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description'),
    durationMinutes: integer('duration_minutes').notNull(),
    priceMinor: integer('price_minor').notNull(),
    currency: varchar('currency', { length: 3 }).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check('services_duration_positive', sql`${table.durationMinutes} > 0`),
    check('services_price_nonnegative', sql`${table.priceMinor} >= 0`),
    check('services_currency_three_characters', sql`length(${table.currency}) = 3`),
  ],
);
