import { IsNumber, Min, Max } from 'class-validator';

export class DepositDto {
  @IsNumber()
  @Min(100, { message: 'Minimum deposit amount is Rs.100' })
  @Max(100000, { message: 'Maximum deposit amount is Rs.1,00,000' })
  amount: number;
}
