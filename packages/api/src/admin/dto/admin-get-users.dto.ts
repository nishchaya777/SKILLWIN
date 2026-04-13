import { IsOptional, IsString, IsIn } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class AdminGetUsersDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  @IsIn(['active', 'suspended', 'banned'])
  status?: string;

  @IsOptional()
  @IsString()
  @IsIn(['pending', 'submitted', 'verified', 'rejected'])
  kycStatus?: string;
}
