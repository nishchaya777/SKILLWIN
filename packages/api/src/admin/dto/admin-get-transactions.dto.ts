import { IsOptional, IsString, IsIn, IsDateString, IsUUID } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class AdminGetTransactionsDto extends PaginationDto {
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

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  @IsUUID()
  userId?: string;
}
