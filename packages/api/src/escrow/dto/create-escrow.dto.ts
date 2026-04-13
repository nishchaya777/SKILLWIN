import { IsString, IsUUID, IsOptional, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEscrowDto {
  @IsUUID()
  propertyId: string;

  @IsUUID()
  ownerId: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  securityDepositAmount?: number;
}
