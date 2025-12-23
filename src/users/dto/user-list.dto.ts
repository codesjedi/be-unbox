import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { FeeType } from '@prisma/client';

export class UserListDto extends PaginationDto {
  @ApiProperty({
    example: '',
    required: false,
  })
  search: string;

  @ApiProperty({
    example: 'PREFERENTIAL | STANDARD',
    required: false,
  })
  fee: FeeType;

  @ApiProperty({
    example: 'group-uuid',
    required: false,
    description: 'Filter users by group ID',
  })
  groupId?: string;
}
