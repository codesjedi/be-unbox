import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class BackofficeNotificationListDto extends PaginationDto {
  @ApiProperty({
    example: 'NOTIFICATION TITLE',
    required: false,
  })
  search?: string;

  @ApiProperty({
    example: true,
    required: false,
  })
  status?: 'true' | 'false' 
}
