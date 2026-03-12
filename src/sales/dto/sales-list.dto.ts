import { ApiProperty } from '@nestjs/swagger';
import { PaginationDto } from '@common/dtos/pagination.dto';
import { PaymentMethod } from '@prisma/client';

export class SalesListDto extends PaginationDto {
  @ApiProperty({
    example: '',
    required: false,
  })
  search: string;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  from: Date;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  to: Date;

  @ApiProperty({
    example: 'true | false',
    required: false,
  })
  delivery: string;

  @ApiProperty({
    example: 'true | false',
    required: false,
  })
  verified: string;

  @ApiProperty({
    enum: PaymentMethod,
    required: false,
  })
  paymentMethod?: PaymentMethod;
}
