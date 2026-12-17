import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, gt, lt, ne, sql } from 'drizzle-orm';
import { DatabaseService } from '../database/database.service';
import { appointments } from '../database/schemas/appointments.schema';
import { services } from '../database/schemas/services.schema';
import {
  salonConfig,
  salonUtcOffset,
  slotIntervalMinutes,
} from '../salon/salon.config';
import { SalonService } from '../salon/salon.service';
import type { AvailabilityQueryDto } from './dto/availability-query.dto';
import type { AppointmentPageQueryDto } from './dto/appointment-page-query.dto';
import type { BookAppointmentDto } from './dto/book-appointment.dto';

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
const slotIntervalMs = slotIntervalMinutes * minuteMs;
const salonClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: salonConfig.timezone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const salonCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: salonConfig.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const appointmentFields = {
  id: appointments.id,
  serviceId: appointments.serviceId,
  startsAt: appointments.startsAt,
  endsAt: appointments.endsAt,
  bookedDurationMinutes: appointments.bookedDurationMinutes,
  bookedPriceMinor: appointments.bookedPriceMinor,
  status: appointments.status,
};

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly salonService: SalonService,
  ) {}

  private getSchedule(date: string) {
    const calendarDay = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(calendarDay.getTime()) ||
      calendarDay.toISOString().slice(0, 10) !== date
    ) {
      throw new BadRequestException('date must be a valid calendar date');
    }

    const dayOfWeek = weekdays[calendarDay.getUTCDay()];
    const hours = salonConfig.openingHours[dayOfWeek];
    const window = hours && {
      opensAt: new Date(`${date}T${hours.opensAt}:00${salonUtcOffset}`),
      closesAt: new Date(`${date}T${hours.closesAt}:00${salonUtcOffset}`),
    };
    return { dayOfWeek, hours, window };
  }

  private overlappingBookings(startsAt: Date, endsAt: Date) {
    return and(
      lt(appointments.startsAt, endsAt),
      gt(appointments.endsAt, startsAt),
      ne(appointments.status, 'cancelled'),
    );
  }

  async getAvailability({ date, time, serviceId }: AvailabilityQueryDto) {
    const { dayOfWeek, hours, window } = this.getSchedule(date);
    const result = {
      date,
      dayOfWeek,
      timezone: salonConfig.timezone,
      openingHours: hours,
      slotIntervalMinutes,
    };
    if (!window) return { ...result, slots: [] };

    const { opensAt, closesAt } = window;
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
        .where(this.overlappingBookings(opensAt, closesAt)),
    ]);

    const requestedServices = serviceId
      ? catalogue.filter((service) => service.id === serviceId.toLowerCase())
      : catalogue;
    const slots = [];
    for (
      let start = opensAt.getTime();
      start < closesAt.getTime();
      start += slotIntervalMs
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

  async book(customerId: string, input: BookAppointmentDto) {
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new BadRequestException('startsAt must be a valid timestamp');
    }
    const { window } = this.getSchedule(salonCalendar.format(startsAt));
    if (
      !window ||
      startsAt < window.opensAt ||
      startsAt >= window.closesAt ||
      (startsAt.getTime() - window.opensAt.getTime()) % slotIntervalMs !== 0
    ) {
      throw new BadRequestException('Choose a start time offered by the salon');
    }

    return this.database.db.transaction(
      async (tx) => {
        // One staff member means all booking writes share the same schedule.
        // Hold this lock through the overlap check and insert.
        await tx.execute(
          sql`LOCK TABLE ${appointments} IN SHARE ROW EXCLUSIVE MODE`,
        );

        const [existing] = await tx
          .select(appointmentFields)
          .from(appointments)
          .where(
            and(
              eq(appointments.customerId, customerId),
              eq(appointments.serviceId, input.serviceId),
              eq(appointments.startsAt, startsAt),
              ne(appointments.status, 'cancelled'),
            ),
          )
          .limit(1);
        if (existing) return existing;

        const [service] = await tx
          .select({
            durationMinutes: services.durationMinutes,
            priceMinor: services.priceMinor,
          })
          .from(services)
          .where(
            and(eq(services.id, input.serviceId), eq(services.isActive, true)),
          )
          .for('share');
        if (!service) throw new NotFoundException('Active service not found');

        const endsAt = new Date(
          startsAt.getTime() + service.durationMinutes * minuteMs,
        );
        if (startsAt.getTime() <= Date.now() || endsAt > window.closesAt) {
          throw new ConflictException('This slot is no longer available');
        }
        const [overlap] = await tx
          .select({ id: appointments.id })
          .from(appointments)
          .where(this.overlappingBookings(startsAt, endsAt))
          .limit(1);
        if (overlap)
          throw new ConflictException('This slot is no longer available');

        const [created] = await tx
          .insert(appointments)
          .values({
            customerId,
            serviceId: input.serviceId,
            startsAt,
            endsAt,
            bookedDurationMinutes: service.durationMinutes,
            bookedPriceMinor: service.priceMinor,
          })
          .returning(appointmentFields);
        return created;
      },
      { isolationLevel: 'read committed' },
    );
  }

  async listForCustomer(
    customerId: string,
    { page, limit }: AppointmentPageQueryDto,
  ) {
    const rows = await this.database.db
      .select({ ...appointmentFields, serviceName: services.name })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(eq(appointments.customerId, customerId))
      .orderBy(desc(appointments.startsAt), desc(appointments.id))
      .limit(limit + 1)
      .offset((page - 1) * limit);

    return {
      appointments: rows.slice(0, limit),
      page,
      limit,
      hasNextPage: rows.length > limit,
    };
  }
}
