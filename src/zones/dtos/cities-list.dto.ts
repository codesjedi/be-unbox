import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class CitiesListDto extends PaginationDto {
  @ApiProperty()
  search?: string;
}
