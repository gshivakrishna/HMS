import { IsOptional, IsString } from 'class-validator';

export class CreateAllergyDto {
  @IsString()
  substance!: string;

  @IsOptional() @IsString()
  reaction?: string;

  @IsOptional() @IsString()
  severity?: string;
}
