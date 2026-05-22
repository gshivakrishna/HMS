import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from '../appointments/appointments.service';

@ApiTags('opd-queue')
@ApiBearerAuth()
@Controller('opd-queue')
export class OpdQueueController {
  constructor(private appointments: AppointmentsService) {}

  @Get()
  snapshot(@Query('doctorId') doctorId?: string) {
    return this.appointments.opdQueue(doctorId);
  }
}
