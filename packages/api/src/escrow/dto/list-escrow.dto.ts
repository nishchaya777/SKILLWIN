import { IsOptional, IsString, IsIn } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class ListEscrowDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @IsIn(['pending', 'signed', 'active', 'released', 'disputed'])
  status?: string;

  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;
}
