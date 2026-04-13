import {
  IsString,
  IsOptional,
  MaxLength,
  IsNumber,
  IsBoolean,
  IsInt,
  Min,
  IsDecimal,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePropertyDto {
  @IsString()
  @MaxLength(300)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @MaxLength(30)
  propertyType: string;

  @IsString()
  @MaxLength(500)
  addressLine1: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  addressLine2?: string;

  @IsString()
  @MaxLength(100)
  city: string;

  @IsString()
  @MaxLength(50)
  state: string;

  @IsString()
  @MaxLength(6)
  pincode: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaSqft: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaGaj?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rooms?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bathrooms?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  kitchens?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  floors?: number;

  @IsOptional()
  @IsBoolean()
  hasParking?: boolean;

  @IsOptional()
  @IsBoolean()
  hasGarden?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  constructionYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  furnishing?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  internalPrice: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  prizeWorth: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  serviceFeePct: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  serviceFeeAmount: number;

  @IsOptional()
  @IsArray()
  photos?: string[];

  @IsOptional()
  @IsString()
  coverPhotoUrl?: string;
}
