import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { AppointmentStatus } from '@prisma/client';

export class UpdateAppointmentDto {
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsInt() @Min(5) @Max(240) durationMin?: number;
  @IsOptional() @IsString() reason?: string;
  @IsOptional() @IsEnum(AppointmentStatus) status?: AppointmentStatus;
}
