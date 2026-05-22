import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateEncounterDto } from './dto/create-encounter.dto';
import { UpdateEncounterDto } from './dto/update-encounter.dto';
import { CreateVitalsDto } from './dto/create-vitals.dto';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

@Injectable()
export class EncountersService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateEncounterDto) {
    return this.prisma.encounter.create({
      data: {
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        appointmentId: dto.appointmentId,
        chiefComplaint: dto.chiefComplaint,
      },
    });
  }

  async get(id: string) {
    const enc = await this.prisma.encounter.findUnique({
      where: { id },
      include: {
        patient: true,
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        vitals: { orderBy: { recordedAt: 'desc' } },
        prescriptions: true,
      },
    });
    if (!enc) throw new NotFoundException('Encounter not found');
    return enc;
  }

  listForPatient(patientId: string) {
    return this.prisma.encounter.findMany({
      where: { patientId },
      orderBy: { startedAt: 'desc' },
      include: {
        doctor: { include: { user: { select: { firstName: true, lastName: true } } } },
        vitals: { take: 1, orderBy: { recordedAt: 'desc' } },
      },
    });
  }

  async update(id: string, dto: UpdateEncounterDto) {
    await this.get(id);
    return this.prisma.encounter.update({
      where: { id },
      data: { ...dto, endedAt: dto.end ? new Date() : undefined },
    });
  }

  async addVitals(encounterId: string, dto: CreateVitalsDto) {
    await this.get(encounterId);
    return this.prisma.vitalSign.create({ data: { encounterId, ...dto } });
  }

  async addPrescription(encounterId: string, dto: CreatePrescriptionDto) {
    const enc = await this.get(encounterId);
    return this.prisma.prescription.create({
      data: {
        encounterId,
        doctorId: enc.doctorId,
        medication: dto.medication,
        dosage: dto.dosage,
        frequency: dto.frequency,
        durationDays: dto.durationDays,
        instructions: dto.instructions,
      },
    });
  }
}
