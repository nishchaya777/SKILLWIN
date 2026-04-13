import { IsNotEmpty, IsString, IsIn, IsOptional, MaxLength } from 'class-validator';

export class UpdateUserStatusDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['active', 'suspended', 'banned'])
  status: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
