import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { CreateAllergyDto } from './dto/create-allergy.dto';

@ApiTags('patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Get()
  list(@Query('q') q?: string, @Query('take') take = '50', @Query('skip') skip = '0') {
    return this.patients.list(q, Number(take), Number(skip));
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.patients.get(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.RECEPTIONIST)
  create(@Body() dto: CreatePatientDto) {
    return this.patients.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.RECEPTIONIST, Role.NURSE, Role.DOCTOR)
  update(@Param('id') id: string, @Body() dto: UpdatePatientDto) {
    return this.patients.update(id, dto);
  }

  @Post(':id/allergies')
  @Roles(Role.ADMIN, Role.NURSE, Role.DOCTOR)
  addAllergy(@Param('id') id: string, @Body() dto: CreateAllergyDto) {
    return this.patients.addAllergy(id, dto);
  }
}
