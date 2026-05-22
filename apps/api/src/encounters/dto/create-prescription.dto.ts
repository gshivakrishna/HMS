import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreatePrescriptionDto {
  @IsString() medication!: string;
  @IsString() dosage!: string;
  @IsString() frequency!: string;
  @IsOptional() @IsInt() @Min(1) durationDays?: number;
  @IsOptional() @IsString() instructions?: string;
}
