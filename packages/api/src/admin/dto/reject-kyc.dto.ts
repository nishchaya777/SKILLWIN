import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RejectKycDto {
  @IsNotEmpty({ message: 'Rejection reason is required' })
  @IsString()
  @MaxLength(1000)
  reason: string;
}
