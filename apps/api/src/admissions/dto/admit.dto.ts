import { IsOptional, IsString } from 'class-validator';

export class AdmitDto {
  @IsString() patientId!: string;
  @IsString() bedId!: string;
  @IsOptional() @IsString() reason?: string;
  @IsOptional() @IsString() notes?: string;
}
