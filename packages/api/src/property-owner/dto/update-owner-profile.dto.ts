import { IsString, IsOptional, MaxLength, IsObject } from 'class-validator';

export class UpdateOwnerProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  businessName?: string;

  @IsOptional()
  @IsObject()
  bankDetails?: Record<string, any>;
}
