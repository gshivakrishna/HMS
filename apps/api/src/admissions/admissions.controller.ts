import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { AdmissionsService } from './admissions.service';
import { AdmitDto } from './dto/admit.dto';
import { TransferDto } from './dto/transfer.dto';

@ApiTags('admissions')
@ApiBearerAuth()
@Controller('admissions')
export class AdmissionsController {
  constructor(private readonly admissions: AdmissionsService) {}

  @Get()
  list(@Query('active') active = 'true') {
    return this.admissions.list(active !== 'false');
  }

  @Post()
  @Roles(Role.ADMIN, Role.NURSE, Role.DOCTOR)
  admit(@Body() dto: AdmitDto) {
    return this.admissions.admit(dto);
  }

  @Post(':id/discharge')
  @Roles(Role.ADMIN, Role.DOCTOR)
  discharge(@Param('id') id: string) {
    return this.admissions.discharge(id);
  }

  @Post(':id/transfer')
  @Roles(Role.ADMIN, Role.NURSE, Role.DOCTOR)
  transfer(@Param('id') id: string, @Body() dto: TransferDto) {
    return this.admissions.transfer(id, dto);
  }
}
