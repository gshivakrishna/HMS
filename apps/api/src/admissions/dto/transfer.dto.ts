import { IsString } from 'class-validator';

export class TransferDto {
  @IsString() bedId!: string;
}
