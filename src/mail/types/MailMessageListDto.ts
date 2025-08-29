import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { EmailStatus } from '@prisma/client';

export class EmailMessageListDto extends PaginationDto {
  @ApiProperty({
    example: 'mail@example.com',
    required: false,
  })
  recipient?: string;

  @ApiProperty({
    example: 'Email Subject',
    required: false,
  })
  subject?: string;

  @ApiProperty({
    example: 'SENT',
    required: false,
  })
  status?: EmailStatus;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  to?: Date;

  @ApiProperty({
    example: new Date(),
    required: false,
  })
  from?: Date;
}
