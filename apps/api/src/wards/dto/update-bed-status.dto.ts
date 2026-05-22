import { IsEnum } from 'class-validator';
import { BedStatus } from '@prisma/client';

export class UpdateBedStatusDto {
  @IsEnum(BedStatus) status!: BedStatus;
}
