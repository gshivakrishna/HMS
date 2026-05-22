import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { RealtimeEvents } from '@hms/shared';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private realtime: RealtimeService,
  ) {}

  async create(dto: CreateAppointmentDto) {
    const scheduledAt = new Date(dto.scheduledAt);
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        doctorId: dto.doctorId,
        status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] },
        scheduledAt,
      },
    });
    if (conflict) throw new BadRequestException('Doctor already booked at this time');

    const appt = await this.prisma.appointment.create({
      data: {
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        scheduledAt,
        durationMin: dto.durationMin ?? 15,
        reason: dto.reason,
      },
      include: this.fullInclude(),
    });
    await this.broadcast(appt.doctorId);
    return appt;
  }

  list(filters: { doctorId?: string; date?: string; status?: AppointmentStatus }) {
    const where: Prisma.AppointmentWhereInput = {};
    if (filters.doctorId) where.doctorId = filters.doctorId;
    if (filters.status) where.status = filters.status;
    if (filters.date) {
      const d = new Date(filters.date);
      where.scheduledAt = { gte: startOfDay(d), lt: endOfDay(d) };
    }
    return this.prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      include: this.fullInclude(),
    });
  }

  async get(id: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id },
      include: this.fullInclude(),
    });
    if (!appt) throw new NotFoundException('Appointment not found');
    return appt;
  }

  async update(id: string, dto: UpdateAppointmentDto) {
    const existing = await this.get(id);
    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        durationMin: dto.durationMin,
        reason: dto.reason,
        status: dto.status,
      },
      include: this.fullInclude(),
    });
    await this.broadcast(updated.doctorId);
    if (updated.doctorId !== existing.doctorId) await this.broadcast(existing.doctorId);
    return updated;
  }

  async transition(id: string, target: AppointmentStatus) {
    const appt = await this.get(id);
    const patch: Prisma.AppointmentUpdateInput = { status: target };
    const now = new Date();

    if (target === AppointmentStatus.CHECKED_IN) {
      patch.checkedInAt = now;
      patch.tokenNumber = await this.nextToken(appt.doctorId, now);
    }
    if (target === AppointmentStatus.IN_CONSULTATION) patch.startedAt = now;
    if (target === AppointmentStatus.COMPLETED) patch.endedAt = now;

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: patch,
      include: this.fullInclude(),
    });
    await this.broadcast(updated.doctorId);
    return updated;
  }

  /** Today's queue, grouped/ordered for the OPD board. */
  async opdQueue(doctorId?: string) {
    const now = new Date();
    const where: Prisma.AppointmentWhereInput = {
      scheduledAt: { gte: startOfDay(now), lt: endOfDay(now) },
      status: {
        in: [
          AppointmentStatus.SCHEDULED,
          AppointmentStatus.CHECKED_IN,
          AppointmentStatus.IN_CONSULTATION,
        ],
      },
    };
    if (doctorId) where.doctorId = doctorId;

    return this.prisma.appointment.findMany({
      where,
      orderBy: [{ status: 'asc' }, { tokenNumber: 'asc' }, { scheduledAt: 'asc' }],
      include: this.fullInclude(),
    });
  }

  private fullInclude() {
    return {
      patient: { select: { id: true, mrn: true, firstName: true, lastName: true } },
      doctor: {
        include: {
          user: { select: { firstName: true, lastName: true } },
        },
      },
    } satisfies Prisma.AppointmentInclude;
  }

  private async nextToken(doctorId: string, day: Date) {
    const max = await this.prisma.appointment.aggregate({
      _max: { tokenNumber: true },
      where: {
        doctorId,
        scheduledAt: { gte: startOfDay(day), lt: endOfDay(day) },
      },
    });
    return (max._max.tokenNumber ?? 0) + 1;
  }

  private async broadcast(doctorId: string) {
    const queue = await this.opdQueue(doctorId);
    await this.realtime.publish(RealtimeEvents.OPD_QUEUE_UPDATED, { doctorId, queue });
  }
}
