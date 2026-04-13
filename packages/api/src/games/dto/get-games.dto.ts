import { IsOptional, IsString, IsIn } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class GetGamesDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @IsIn(['waiting', 'active', 'completed', 'abandoned', 'cancelled'])
  status?: string;

  @IsOptional()
  @IsString()
  @IsIn(['chess'])
  gameType?: string;
}
