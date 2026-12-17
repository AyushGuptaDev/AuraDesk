import { BadRequestException, Injectable } from '@nestjs/common';
import { and, gt, lt, ne } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service';
import { appointments } from '../database/schemas/appointments.schema';
import {
  salonConfig,
  salonUtcOffset,
  slotIntervalMinutes,
} from '../salon/salon.config';
import { SalonService } from '../salon/salon.service';
import type { AvailabilityQueryDto } from './dto/availability-query.dto';

const weekdays = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
const minuteMs = 60_000;
const salonClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: salonConfig.timezone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly salonService: SalonService,
  ) {}

  async getAvailability({ date, time, serviceId }: AvailabilityQueryDto) {
    const calendarDay = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(calendarDay.getTime()) ||
      calendarDay.toISOString().slice(0, 10) !== date
    ) {
      throw new BadRequestException('date must be a valid calendar date');
    }

    const dayOfWeek = weekdays[calendarDay.getUTCDay()];
    const hours = salonConfig.openingHours[dayOfWeek];
    const result = {
      date,
      dayOfWeek,
      timezone: salonConfig.timezone,
      openingHours: hours,
      slotIntervalMinutes,
    };
    if (!hours) return { ...result, slots: [] };

    const opensAt = new Date(`${date}T${hours.opensAt}:00${salonUtcOffset}`);
    const closesAt = new Date(`${date}T${hours.closesAt}:00${salonUtcOffset}`);
    const now = Date.now();
    if (closesAt.getTime() <= now) return { ...result, slots: [] };

    const [catalogue, bookings] = await Promise.all([
      this.salonService.listServices(),
      this.database.db
        .select({
          startsAt: appointments.startsAt,
          endsAt: appointments.endsAt,
        })
        .from(appointments)
        .where(
          and(
            lt(appointments.startsAt, closesAt),
            gt(appointments.endsAt, opensAt),
            ne(appointments.status, 'cancelled'),
          ),
        ),
    ]);

    const requestedServices = serviceId
      ? catalogue.filter((service) => service.id === serviceId.toLowerCase())
      : catalogue;
    const slots = [];
    for (
      let start = opensAt.getTime();
      start < closesAt.getTime();
      start += slotIntervalMinutes * minuteMs
    ) {
      if (start < now) continue;
      const startsAt = new Date(start);
      const localTime = salonClock.format(startsAt);
      if (time !== undefined && time !== localTime) continue;

      const availableServices = requestedServices.flatMap((service) => {
        const end = start + service.durationMinutes * minuteMs;
        const fits =
          end <= closesAt.getTime() &&
          !bookings.some(
            (booking) =>
              start < booking.endsAt.getTime() &&
              end > booking.startsAt.getTime(),
          );
        return fits
          ? [{ ...service, endsAt: new Date(end).toISOString() }]
          : [];
      });

      if (availableServices.length > 0) {
        slots.push({
          time: localTime,
          startsAt: startsAt.toISOString(),
          services: availableServices,
        });
      }
    }

    return { ...result, slots };
  }
}
