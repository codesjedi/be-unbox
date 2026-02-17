import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { PackageStates } from '@prisma/client';
import { IsDate } from 'class-validator';

export class PackageListDto extends PaginationDto {
  @ApiProperty({
    example: 'UB00017',
    required: false,
  })
  search?: string;

  @ApiProperty({
    example: 'true | false',
    required: false,
  })
  sold?: 'true' | 'false';

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  @IsDate()
  to?: Date;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  @IsDate()
  from?: Date;

  @ApiProperty({
    example: PackageStates.IN_DEPOSIT,
    required: false,
  })
  state?: PackageStates;

  @ApiProperty({
    example: 'provider-uuid',
    required: false,
  })
  provider?: string;

  @ApiProperty({
    example: 'group-uuid',
    required: false,
    description: 'Filter packages by group ID',
  })
  groupId?: string;

  @ApiProperty({
    example: 'user-uuid',
    required: false,
    description: 'Filter packages by user ID',
  })
  userId?: string;

  @ApiProperty({
    example: 'true | false',
    required: false,
    description: 'Include delivered packages when state is not provided',
  })
  includeDelivered?: 'true' | 'false';
}
