import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { WardsService } from './wards.service';
import { CreateBedDto } from './dto/create-bed.dto';
import { UpdateBedStatusDto } from './dto/update-bed-status.dto';

@ApiTags('beds')
@ApiBearerAuth()
@Controller('beds')
export class BedsController {
  constructor(private readonly wards: WardsService) {}

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateBedDto) {
    return this.wards.createBed(dto);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN, Role.NURSE)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateBedStatusDto) {
    return this.wards.updateBedStatus(id, dto);
  }
}
