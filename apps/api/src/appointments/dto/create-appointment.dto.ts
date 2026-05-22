import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateAppointmentDto {
  @IsString() patientId!: string;
  @IsString() doctorId!: string;
  @IsDateString() scheduledAt!: string;
  @IsOptional() @IsInt() @Min(5) @Max(240) durationMin?: number;
  @IsOptional() @IsString() reason?: string;
}
