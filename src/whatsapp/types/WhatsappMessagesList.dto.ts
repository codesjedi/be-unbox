import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { WhatsappMessageStatus } from '@prisma/client';
import { AvailableWhatsappTemplates } from './SendTemplateOptions';

export class WhatsappMessageListDto extends PaginationDto {
  @ApiProperty({
    example: '595991234983',
    required: false,
  })
  phoneNumber?: string;

  @ApiProperty({
    example: 'FAILED',
    required: false,
  })
  status?: WhatsappMessageStatus;

  @ApiProperty({
    example: 'FAILED',
    required: false,
  })
  templateName?: AvailableWhatsappTemplates;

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
