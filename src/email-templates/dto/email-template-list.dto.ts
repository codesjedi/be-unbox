import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class EmailTemplateListDto extends PaginationDto {
  @ApiProperty({
    example: 'slug | subject | name',
    required: false,
  })
  search?: string;
}
