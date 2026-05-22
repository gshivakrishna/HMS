import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class AddItemDto {
  @IsString() description!: string;
  @IsNumber() @Min(0.01) quantity!: number;
  @IsNumber() @Min(0) unitPrice!: number;
  @IsOptional() @IsString() encounterId?: string;
  @IsOptional() @IsString() admissionId?: string;
}
