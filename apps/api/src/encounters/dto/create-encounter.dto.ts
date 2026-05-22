import { IsOptional, IsString } from 'class-validator';

export class CreateEncounterDto {
  @IsString() patientId!: string;
  @IsString() doctorId!: string;
  @IsOptional() @IsString() appointmentId?: string;
  @IsOptional() @IsString() chiefComplaint?: string;
}
