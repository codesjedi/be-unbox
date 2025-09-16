import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class DeliveryListDto extends PaginationDto {
  @ApiProperty({
    example: new Date(),
    required: false,
  })
  from?: Date;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  to?: Date;

  @ApiProperty({
    example: '',
    required: false,
  })
  search?: string;

  @ApiProperty({
    example: 'role-uuid',
    required: false,
  })
  createdByRole?: string;

  @ApiProperty({
    example: 'REQUESTED | IN_TRANSIT | DELIVERED',
    required: false,
  })
  status?: string;

  @ApiProperty({
    example: 'AEX | TERCERIZADO',
    required: false,
  })
  provider?: string;

  @ApiProperty({
    example: 'PENDING | PAID',
    required: false,
  })
  paymentState?: string;
}
