import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppointmentStatus, Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@ApiTags('appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  list(
    @Query('doctorId') doctorId?: string,
    @Query('date') date?: string,
    @Query('status') status?: AppointmentStatus,
  ) {
    return this.appointments.list({ doctorId, date, status });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.appointments.get(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  create(@Body() dto: CreateAppointmentDto) {
    return this.appointments.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  update(@Param('id') id: string, @Body() dto: UpdateAppointmentDto) {
    return this.appointments.update(id, dto);
  }

  @Post(':id/check-in')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.NURSE)
  checkIn(@Param('id') id: string) {
    return this.appointments.transition(id, AppointmentStatus.CHECKED_IN);
  }

  @Post(':id/start')
  @Roles(Role.ADMIN, Role.DOCTOR)
  start(@Param('id') id: string) {
    return this.appointments.transition(id, AppointmentStatus.IN_CONSULTATION);
  }

  @Post(':id/complete')
  @Roles(Role.ADMIN, Role.DOCTOR)
  complete(@Param('id') id: string) {
    return this.appointments.transition(id, AppointmentStatus.COMPLETED);
  }

  @Post(':id/cancel')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.DOCTOR)
  cancel(@Param('id') id: string) {
    return this.appointments.transition(id, AppointmentStatus.CANCELLED);
  }
}
