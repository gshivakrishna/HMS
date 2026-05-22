import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { WardsService } from './wards.service';
import { CreateWardDto } from './dto/create-ward.dto';

@ApiTags('wards')
@ApiBearerAuth()
@Controller('wards')
export class WardsController {
  constructor(private readonly wards: WardsService) {}

  @Get()
  list() {
    return this.wards.listWards();
  }

  @Get('board')
  board() {
    return this.wards.board();
  }

  @Post()
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateWardDto) {
    return this.wards.createWard(dto);
  }
}
