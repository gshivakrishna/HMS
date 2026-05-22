import { PrismaClient, Role, Gender, BedStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hms.local' },
    update: {},
    create: {
      email: 'admin@hms.local',
      passwordHash,
      firstName: 'System',
      lastName: 'Admin',
      role: Role.ADMIN,
    },
  });

  const doctorUser = await prisma.user.upsert({
    where: { email: 'dr.smith@hms.local' },
    update: {},
    create: {
      email: 'dr.smith@hms.local',
      passwordHash,
      firstName: 'Alice',
      lastName: 'Smith',
      role: Role.DOCTOR,
    },
  });

  const doctor = await prisma.doctor.upsert({
    where: { userId: doctorUser.id },
    update: {},
    create: {
      userId: doctorUser.id,
      specialty: 'General Medicine',
      licenseNumber: 'LIC-0001',
      roomNumber: 'OPD-101',
    },
  });

  await prisma.user.upsert({
    where: { email: 'nurse@hms.local' },
    update: {},
    create: {
      email: 'nurse@hms.local',
      passwordHash,
      firstName: 'Nina',
      lastName: 'Nurse',
      role: Role.NURSE,
    },
  });

  await prisma.user.upsert({
    where: { email: 'reception@hms.local' },
    update: {},
    create: {
      email: 'reception@hms.local',
      passwordHash,
      firstName: 'Rita',
      lastName: 'Receptionist',
      role: Role.RECEPTIONIST,
    },
  });

  await prisma.user.upsert({
    where: { email: 'billing@hms.local' },
    update: {},
    create: {
      email: 'billing@hms.local',
      passwordHash,
      firstName: 'Bo',
      lastName: 'Billing',
      role: Role.BILLING,
    },
  });

  const patient = await prisma.patient.upsert({
    where: { mrn: 'MRN-0001' },
    update: {},
    create: {
      mrn: 'MRN-0001',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: new Date('1985-06-15'),
      gender: Gender.MALE,
      phone: '+1-555-0100',
      bloodGroup: 'O+',
    },
  });

  // Wards + beds
  const ward = await prisma.ward.upsert({
    where: { name: 'General Ward A' },
    update: {},
    create: { name: 'General Ward A', floor: 2, category: 'GENERAL' },
  });

  for (let i = 1; i <= 6; i++) {
    await prisma.bed.upsert({
      where: { wardId_number: { wardId: ward.id, number: `A-${i}` } },
      update: {},
      create: {
        wardId: ward.id,
        number: `A-${i}`,
        status: i === 1 ? BedStatus.OCCUPIED : BedStatus.AVAILABLE,
        dailyRate: 1500,
      },
    });
  }

  const icu = await prisma.ward.upsert({
    where: { name: 'ICU' },
    update: {},
    create: { name: 'ICU', floor: 3, category: 'ICU' },
  });
  for (let i = 1; i <= 4; i++) {
    await prisma.bed.upsert({
      where: { wardId_number: { wardId: icu.id, number: `ICU-${i}` } },
      update: {},
      create: { wardId: icu.id, number: `ICU-${i}`, status: BedStatus.AVAILABLE, dailyRate: 6000 },
    });
  }

  // A sample appointment for today
  const today = new Date();
  today.setHours(10, 0, 0, 0);
  await prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      scheduledAt: today,
      reason: 'Annual checkup',
    },
  });

  console.log('Seeded users:');
  console.log('  admin@hms.local        / password123');
  console.log('  dr.smith@hms.local     / password123');
  console.log('  nurse@hms.local        / password123');
  console.log('  reception@hms.local    / password123');
  console.log('  billing@hms.local      / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
