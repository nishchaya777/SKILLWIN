import { IsOptional, IsString, IsIn } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class GetTransactionsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @IsIn([
    'deposit',
    'withdrawal',
    'entry_fee',
    'prize_credit',
    'tds_deduction',
    'refund',
  ])
  type?: string;

  @IsOptional()
  @IsString()
  @IsIn(['pending', 'completed', 'failed', 'rejected'])
  status?: string;
}
