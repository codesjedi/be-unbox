import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { InvoiceStates } from '@prisma/client';
import { IsDate } from 'class-validator';

export class InvoicesListDto extends PaginationDto {
  @ApiProperty({
    example: 'UB00017',
    required: false,
  })
  search: string;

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
    example: InvoiceStates.APPROVED,
    required: false,
  })
  state?: InvoiceStates;
}
