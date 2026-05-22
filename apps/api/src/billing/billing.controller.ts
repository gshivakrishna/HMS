import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InvoiceStatus, Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { BillingService } from './billing.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { AddItemDto } from './dto/add-item.dto';
import { PayDto } from './dto/pay.dto';

@ApiTags('billing')
@ApiBearerAuth()
@Controller('invoices')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  list(@Query('status') status?: InvoiceStatus, @Query('patientId') patientId?: string) {
    return this.billing.list(status, patientId);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.billing.get(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.BILLING, Role.RECEPTIONIST)
  create(@Body() dto: CreateInvoiceDto) {
    return this.billing.create(dto);
  }

  @Post(':id/items')
  @Roles(Role.ADMIN, Role.BILLING)
  addItem(@Param('id') id: string, @Body() dto: AddItemDto) {
    return this.billing.addItem(id, dto);
  }

  @Post(':id/issue')
  @Roles(Role.ADMIN, Role.BILLING)
  issue(@Param('id') id: string) {
    return this.billing.issue(id);
  }

  @Post(':id/payments')
  @Roles(Role.ADMIN, Role.BILLING)
  pay(@Param('id') id: string, @Body() dto: PayDto) {
    return this.billing.pay(id, dto);
  }

  @Post('admission/:admissionId/generate')
  @Roles(Role.ADMIN, Role.BILLING)
  fromAdmission(@Param('admissionId') admissionId: string) {
    return this.billing.generateForAdmission(admissionId);
  }
}
