import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { FeeType } from '@prisma/client';
import { Transform } from 'class-transformer';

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

  @ApiProperty({
    example: 'true',
    required: false,
    description: 'Filter users by active status',
  })
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  active?: boolean;
}
