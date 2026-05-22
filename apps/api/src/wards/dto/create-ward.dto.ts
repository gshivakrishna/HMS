import { IsInt, IsString, Min } from 'class-validator';

export class CreateWardDto {
  @IsString() name!: string;
  @IsInt() @Min(-5) floor!: number;
  @IsString() category!: string;
}
