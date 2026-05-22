import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class DoctorsService {
  constructor(private prisma: PrismaService) {}

  list() {
    return this.prisma.doctor.findMany({
      include: { user: { select: { firstName: true, lastName: true, email: true } } },
      orderBy: { user: { lastName: 'asc' } },
    });
  }
}
