import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BedStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { RealtimeEvents } from '@hms/shared';
import { CreateWardDto } from './dto/create-ward.dto';
import { CreateBedDto } from './dto/create-bed.dto';
import { UpdateBedStatusDto } from './dto/update-bed-status.dto';

@Injectable()
export class WardsService {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeService,
  ) {}

  createWard(dto: CreateWardDto) {
    return this.prisma.ward.create({ data: dto });
  }

  listWards() {
    return this.prisma.ward.findMany({
      orderBy: [{ floor: 'asc' }, { name: 'asc' }],
      include: { beds: { orderBy: { number: 'asc' } } },
    });
  }

  async board() {
    const wards = await this.prisma.ward.findMany({
      orderBy: [{ floor: 'asc' }, { name: 'asc' }],
      include: {
        beds: {
          orderBy: { number: 'asc' },
          include: {
            admissions: {
              where: { status: 'ACTIVE' },
              include: {
                patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
              },
            },
          },
        },
      },
    });
    return wards.map((w) => ({
      id: w.id,
      name: w.name,
      floor: w.floor,
      category: w.category,
      beds: w.beds.map((b) => ({
        id: b.id,
        number: b.number,
        status: b.status,
        dailyRate: b.dailyRate,
        currentPatient: b.admissions[0]?.patient ?? null,
        admittedAt: b.admissions[0]?.admittedAt ?? null,
      })),
      stats: {
        total: w.beds.length,
        available: w.beds.filter((b) => b.status === BedStatus.AVAILABLE).length,
        occupied: w.beds.filter((b) => b.status === BedStatus.OCCUPIED).length,
      },
    }));
  }

  async createBed(dto: CreateBedDto) {
    return this.prisma.bed.create({
      data: { wardId: dto.wardId, number: dto.number, dailyRate: dto.dailyRate },
    });
  }

  async updateBedStatus(bedId: string, dto: UpdateBedStatusDto) {
    const bed = await this.prisma.bed.findUnique({ where: { id: bedId } });
    if (!bed) throw new NotFoundException('Bed not found');
    if (bed.status === BedStatus.OCCUPIED && dto.status !== BedStatus.OCCUPIED) {
      const active = await this.prisma.admission.findFirst({
        where: { bedId, status: 'ACTIVE' },
      });
      if (active) {
        throw new BadRequestException(
          'Cannot change status of an occupied bed without discharging the patient',
        );
      }
    }
    const updated = await this.prisma.bed.update({
      where: { id: bedId },
      data: { status: dto.status },
    });
    await this.broadcastBoard();
    return updated;
  }

  async broadcastBoard() {
    const board = await this.board();
    await this.realtime.publish(RealtimeEvents.WARD_BOARD_UPDATED, { board });
  }
}
