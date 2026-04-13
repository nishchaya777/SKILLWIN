import { IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class WithdrawDto {
  @IsNumber()
  @Min(100, { message: 'Minimum withdrawal amount is Rs.100' })
  amount: number;

  @IsOptional()
  @IsString()
  @IsUUID()
  bankAccountId?: string;
}
