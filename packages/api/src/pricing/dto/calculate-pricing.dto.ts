import { IsNumber, Min, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CalculatePricingDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  internalPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxParticipants: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  serviceFeePct?: number;
}
