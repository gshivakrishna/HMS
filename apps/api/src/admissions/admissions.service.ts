import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AdmissionStatus, BedStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { WardsService } from '../wards/wards.service';
import { AdmitDto } from './dto/admit.dto';
import { TransferDto } from './dto/transfer.dto';

@Injectable()
export class AdmissionsService {
  constructor(
    private prisma: PrismaService,
    private wards: WardsService,
  ) {}

  list(active = true) {
    return this.prisma.admission.findMany({
      where: active ? { status: AdmissionStatus.ACTIVE } : undefined,
      orderBy: { admittedAt: 'desc' },
      include: {
        patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
        bed: { include: { ward: true } },
      },
    });
  }

  async admit(dto: AdmitDto) {
    return this.prisma.$transaction(async (tx) => {
      const bed = await tx.bed.findUnique({ where: { id: dto.bedId } });
      if (!bed) throw new NotFoundException('Bed not found');
      if (bed.status !== BedStatus.AVAILABLE) {
        throw new BadRequestException(`Bed is ${bed.status}, cannot admit`);
      }

      const dup = await tx.admission.findFirst({
        where: { patientId: dto.patientId, status: AdmissionStatus.ACTIVE },
      });
      if (dup) throw new BadRequestException('Patient already has an active admission');

      const admission = await tx.admission.create({
        data: {
          patientId: dto.patientId,
          bedId: dto.bedId,
          reason: dto.reason,
          notes: dto.notes,
        },
      });
      await tx.bed.update({ where: { id: dto.bedId }, data: { status: BedStatus.OCCUPIED } });
      return admission;
    }).then(async (admission) => {
      await this.wards.broadcastBoard();
      return admission;
    });
  }

  async discharge(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const admission = await tx.admission.findUnique({ where: { id } });
      if (!admission) throw new NotFoundException('Admission not found');
      if (admission.status !== AdmissionStatus.ACTIVE) {
        throw new BadRequestException('Admission is not active');
      }
      const updated = await tx.admission.update({
        where: { id },
        data: { status: AdmissionStatus.DISCHARGED, dischargedAt: new Date() },
      });
      await tx.bed.update({
        where: { id: admission.bedId },
        data: { status: BedStatus.CLEANING },
      });
      return updated;
    }).then(async (admission) => {
      await this.wards.broadcastBoard();
      return admission;
    });
  }

  async transfer(id: string, dto: TransferDto) {
    return this.prisma.$transaction(async (tx) => {
      const admission = await tx.admission.findUnique({ where: { id } });
      if (!admission) throw new NotFoundException('Admission not found');
      if (admission.status !== AdmissionStatus.ACTIVE) {
        throw new BadRequestException('Cannot transfer non-active admission');
      }
      const target = await tx.bed.findUnique({ where: { id: dto.bedId } });
      if (!target || target.status !== BedStatus.AVAILABLE) {
        throw new BadRequestException('Target bed is not available');
      }
      await tx.bed.update({ where: { id: admission.bedId }, data: { status: BedStatus.CLEANING } });
      await tx.bed.update({ where: { id: dto.bedId }, data: { status: BedStatus.OCCUPIED } });
      return tx.admission.update({ where: { id }, data: { bedId: dto.bedId } });
    }).then(async (admission) => {
      await this.wards.broadcastBoard();
      return admission;
    });
  }
}
