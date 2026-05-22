import { IsNumber, IsString, Min } from 'class-validator';

export class CreateBedDto {
  @IsString() wardId!: string;
  @IsString() number!: string;
  @IsNumber() @Min(0) dailyRate!: number;
}
