import { IsISO8601, IsUUID, Matches } from 'class-validator';

export class BookAppointmentDto {
  @IsUUID()
  serviceId!: string;

  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/,
    {
      message: 'startsAt must be an ISO timestamp with a timezone',
    },
  )
  startsAt!: string;
}
