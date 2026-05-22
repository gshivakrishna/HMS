import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { AddItemDto } from './dto/add-item.dto';
import { PayDto } from './dto/pay.dto';

const TAX_RATE = 0.05;

@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  list(status?: InvoiceStatus, patientId?: string) {
    return this.prisma.invoice.findMany({
      where: { status, patientId },
      orderBy: { createdAt: 'desc' },
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
      },
    });
  }

  async get(id: string) {
    const inv = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        patient: true,
        items: { orderBy: { id: 'asc' } },
        payments: { orderBy: { paidAt: 'desc' } },
      },
    });
    if (!inv) throw new NotFoundException('Invoice not found');
    return inv;
  }

  async create(dto: CreateInvoiceDto) {
    const number = await this.nextNumber();
    return this.prisma.invoice.create({
      data: {
        number,
        patientId: dto.patientId,
        notes: dto.notes,
        status: InvoiceStatus.DRAFT,
      },
      include: { items: true, payments: true },
    });
  }

  async addItem(invoiceId: string, dto: AddItemDto) {
    const inv = await this.get(invoiceId);
    if (inv.status === InvoiceStatus.PAID || inv.status === InvoiceStatus.VOID) {
      throw new BadRequestException('Cannot modify a finalized invoice');
    }
    const amount = Number(dto.quantity) * Number(dto.unitPrice);
    return this.prisma.$transaction(async (tx) => {
      await tx.invoiceItem.create({
        data: {
          invoiceId,
          description: dto.description,
          quantity: new Prisma.Decimal(dto.quantity),
          unitPrice: new Prisma.Decimal(dto.unitPrice),
          amount: new Prisma.Decimal(amount),
          encounterId: dto.encounterId,
          admissionId: dto.admissionId,
        },
      });
      return this.recompute(tx, invoiceId);
    });
  }

  async issue(id: string) {
    const inv = await this.get(id);
    if (inv.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT invoices can be issued');
    }
    return this.prisma.invoice.update({
      where: { id },
      data: { status: InvoiceStatus.ISSUED, issuedAt: new Date() },
    });
  }

  async pay(id: string, dto: PayDto) {
    return this.prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.findUnique({ where: { id } });
      if (!inv) throw new NotFoundException('Invoice not found');
      if (inv.status === InvoiceStatus.VOID || inv.status === InvoiceStatus.PAID) {
        throw new BadRequestException(`Invoice is ${inv.status}`);
      }
      await tx.payment.create({
        data: {
          invoiceId: id,
          amount: new Prisma.Decimal(dto.amount),
          method: dto.method,
          reference: dto.reference,
        },
      });
      return this.recompute(tx, id);
    });
  }

  /** Build an invoice automatically from an admission's bed-days + linked encounter charges. */
  async generateForAdmission(admissionId: string) {
    const admission = await this.prisma.admission.findUnique({
      where: { id: admissionId },
      include: { bed: true, patient: true },
    });
    if (!admission) throw new NotFoundException('Admission not found');

    const start = admission.admittedAt;
    const end = admission.dischargedAt ?? new Date();
    const ms = end.getTime() - start.getTime();
    const days = Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));

    const inv = await this.create({ patientId: admission.patientId });
    await this.addItem(inv.id, {
      description: `Bed charges (${admission.bed.number}) x ${days} day(s)`,
      quantity: days,
      unitPrice: Number(admission.bed.dailyRate),
      admissionId,
    });
    return this.get(inv.id);
  }

  private async recompute(tx: Prisma.TransactionClient, invoiceId: string) {
    const items = await tx.invoiceItem.findMany({ where: { invoiceId } });
    const subtotal = items.reduce((acc, i) => acc + Number(i.amount), 0);
    const tax = +(subtotal * TAX_RATE).toFixed(2);
    const total = +(subtotal + tax).toFixed(2);
    const payments = await tx.payment.findMany({ where: { invoiceId } });
    const amountPaid = payments.reduce((acc, p) => acc + Number(p.amount), 0);

    let status: InvoiceStatus = InvoiceStatus.DRAFT;
    const inv = await tx.invoice.findUnique({ where: { id: invoiceId } });
    if (inv?.status === InvoiceStatus.VOID) status = InvoiceStatus.VOID;
    else if (amountPaid >= total && total > 0) status = InvoiceStatus.PAID;
    else if (amountPaid > 0) status = InvoiceStatus.PARTIALLY_PAID;
    else if (inv?.status === InvoiceStatus.ISSUED || inv?.issuedAt) status = InvoiceStatus.ISSUED;

    return tx.invoice.update({
      where: { id: invoiceId },
      data: {
        subtotal: new Prisma.Decimal(subtotal),
        tax: new Prisma.Decimal(tax),
        total: new Prisma.Decimal(total),
        amountPaid: new Prisma.Decimal(amountPaid),
        status,
        paidAt: status === InvoiceStatus.PAID ? new Date() : null,
      },
      include: { items: true, payments: true, patient: true },
    });
  }

  private async nextNumber() {
    const year = new Date().getFullYear();
    const count = await this.prisma.invoice.count({
      where: { createdAt: { gte: new Date(year, 0, 1) } },
    });
    return `INV-${year}-${String(count + 1).padStart(5, '0')}`;
  }
}
