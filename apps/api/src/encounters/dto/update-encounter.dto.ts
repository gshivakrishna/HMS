import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateEncounterDto {
  @IsOptional() @IsString() diagnosis?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsString() chiefComplaint?: string;
  @IsOptional() @IsBoolean() end?: boolean;
}
