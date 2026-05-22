import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class PayDto {
  @IsNumber() @Min(0.01) amount!: number;
  @IsString() @IsIn(['CASH', 'CARD', 'UPI', 'INSURANCE', 'BANK_TRANSFER']) method!: string;
  @IsOptional() @IsString() reference?: string;
}
