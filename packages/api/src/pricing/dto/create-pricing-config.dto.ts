import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePricingConfigDto {
  @IsString()
  propertyType: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  serviceFeePct: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  platformFeePct: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  gstRate?: number;
}
