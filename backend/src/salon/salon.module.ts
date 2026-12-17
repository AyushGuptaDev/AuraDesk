import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { SalonController } from './salon.controller';
import { SalonService } from './salon.service';

@Module({
  imports: [DatabaseModule],
  controllers: [SalonController],
  providers: [SalonService],
  exports: [SalonService],
})
export class SalonModule {}
