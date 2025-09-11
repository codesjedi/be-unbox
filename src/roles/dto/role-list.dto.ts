import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class RoleListDto extends PaginationDto {
  @ApiProperty({
    example: 'ROLE_NAME',
    required: false,
  })
  search?: string;
}
