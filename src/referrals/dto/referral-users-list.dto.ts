import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class ReferralUsersListDto extends PaginationDto {
  @ApiProperty({
    required: false,
    example: 'UB10001',
  })
  search?: string;
}
