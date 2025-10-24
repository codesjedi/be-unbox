import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export class ProviderListDto extends PaginationDto {
  @ApiProperty({
    example: 'PROVIDER_NAME',
    required: false,
  })
  search?: string;
}
