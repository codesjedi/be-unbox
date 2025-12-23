import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class GroupListDto extends PaginationDto {
  @ApiProperty({
    example: 'Grupo',
    required: false,
  })
  search?: string;
}

