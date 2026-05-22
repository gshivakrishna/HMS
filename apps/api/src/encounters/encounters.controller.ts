import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { EncountersService } from './encounters.service';
import { CreateEncounterDto } from './dto/create-encounter.dto';
import { UpdateEncounterDto } from './dto/update-encounter.dto';
import { CreateVitalsDto } from './dto/create-vitals.dto';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

@ApiTags('encounters')
@ApiBearerAuth()
@Controller('encounters')
export class EncountersController {
  constructor(private readonly encounters: EncountersService) {}

  @Get()
  list(@Query('patientId') patientId: string) {
    return this.encounters.listForPatient(patientId);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.encounters.get(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.DOCTOR)
  create(@Body() dto: CreateEncounterDto) {
    return this.encounters.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.DOCTOR)
  update(@Param('id') id: string, @Body() dto: UpdateEncounterDto) {
    return this.encounters.update(id, dto);
  }

  @Post(':id/vitals')
  @Roles(Role.ADMIN, Role.DOCTOR, Role.NURSE)
  vitals(@Param('id') id: string, @Body() dto: CreateVitalsDto) {
    return this.encounters.addVitals(id, dto);
  }

  @Post(':id/prescriptions')
  @Roles(Role.ADMIN, Role.DOCTOR)
  prescribe(@Param('id') id: string, @Body() dto: CreatePrescriptionDto) {
    return this.encounters.addPrescription(id, dto);
  }
}
