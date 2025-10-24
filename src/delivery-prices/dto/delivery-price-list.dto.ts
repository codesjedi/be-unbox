import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class DeliveryPriceListDto extends PaginationDto {
  @ApiProperty({
    example: 'CITY, DELIVERY_PROVIDER_NAME',
    required: false,
  })
  search?: string;

  @ApiProperty({
    required: false,
  })
  providerId?: string;
}
