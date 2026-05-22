import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { CreateAllergyDto } from './dto/create-allergy.dto';

@Injectable()
export class PatientsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePatientDto) {
    const mrn = dto.mrn ?? (await this.nextMrn());
    return this.prisma.patient.create({
      data: {
        mrn,
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: new Date(dto.dateOfBirth),
        gender: dto.gender,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        bloodGroup: dto.bloodGroup,
        emergencyContactName: dto.emergencyContactName,
        emergencyContactPhone: dto.emergencyContactPhone,
      },
    });
  }

  list(query?: string, take = 50, skip = 0) {
    const where: Prisma.PatientWhereInput = query
      ? {
          OR: [
            { firstName: { contains: query, mode: 'insensitive' } },
            { lastName: { contains: query, mode: 'insensitive' } },
            { mrn: { contains: query, mode: 'insensitive' } },
            { phone: { contains: query } },
          ],
        }
      : {};
    return this.prisma.patient.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }

  async get(id: string) {
    const p = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        allergies: true,
        admissions: { where: { status: 'ACTIVE' }, include: { bed: { include: { ward: true } } } },
      },
    });
    if (!p) throw new NotFoundException('Patient not found');
    return p;
  }

  async update(id: string, dto: UpdatePatientDto) {
    await this.get(id);
    return this.prisma.patient.update({
      where: { id },
      data: {
        ...dto,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      },
    });
  }

  async addAllergy(patientId: string, dto: CreateAllergyDto) {
    await this.get(patientId);
    return this.prisma.allergy.create({
      data: {
        patientId,
        substance: dto.substance,
        reaction: dto.reaction,
        severity: dto.severity,
      },
    });
  }

  private async nextMrn() {
    const count = await this.prisma.patient.count();
    return `MRN-${String(count + 1).padStart(5, '0')}`;
  }
}
