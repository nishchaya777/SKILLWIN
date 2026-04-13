import { IsString, MinLength } from 'class-validator';

export class DisputeEscrowDto {
  @IsString()
  @MinLength(10)
  reason: string;
}
