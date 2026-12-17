import { IsUUID, Matches, ValidateIf } from 'class-validator';

export class AvailabilityQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must use YYYY-MM-DD' })
  date!: string;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/, {
    message: 'time must use HH:mm in the salon timezone',
  })
  time?: string;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsUUID()
  serviceId?: string;
}
