import { Controller, Get } from '@nestjs/common';
import { SalonService } from './salon.service';

@Controller('api/v1')
export class SalonController {
  constructor(private readonly salonService: SalonService) {}

  @Get('salon')
  getDetails() {
    return this.salonService.getDetails();
  }

  @Get('services')
  listServices() {
    return this.salonService.listServices();
  }
}
