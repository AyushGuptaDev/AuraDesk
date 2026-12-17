import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AppointmentsService } from './appointments.service';
import { AppointmentPageQueryDto } from './dto/appointment-page-query.dto';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { BookAppointmentDto } from './dto/book-appointment.dto';

@Controller('api/v1')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('availability')
  getAvailability(@Query() query: AvailabilityQueryDto) {
    return this.appointmentsService.getAvailability(query);
  }

  @Post('appointments')
  @UseGuards(JwtAuthGuard)
  book(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: BookAppointmentDto,
  ) {
    return this.appointmentsService.book(user.id, input);
  }

  @Get('appointments')
  @UseGuards(JwtAuthGuard)
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AppointmentPageQueryDto,
  ) {
    return this.appointmentsService.listForCustomer(user.id, query);
  }
}
