import { IsOptional, IsString } from 'class-validator';

export class CreateInvoiceDto {
  @IsString() patientId!: string;
  @IsOptional() @IsString() notes?: string;
}
