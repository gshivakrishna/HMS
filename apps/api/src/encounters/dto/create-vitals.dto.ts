import { IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class CreateVitalsDto {
  @IsOptional() @IsNumber() @Min(20) @Max(45) temperatureC?: number;
  @IsOptional() @IsInt() @Min(20) @Max(250) heartRateBpm?: number;
  @IsOptional() @IsInt() @Min(40) @Max(260) systolicBp?: number;
  @IsOptional() @IsInt() @Min(20) @Max(160) diastolicBp?: number;
  @IsOptional() @IsInt() @Min(5) @Max(80) respiratoryRate?: number;
  @IsOptional() @IsInt() @Min(40) @Max(100) oxygenSatPct?: number;
  @IsOptional() @IsNumber() @Min(0.5) @Max(500) weightKg?: number;
  @IsOptional() @IsNumber() @Min(20) @Max(260) heightCm?: number;
}
