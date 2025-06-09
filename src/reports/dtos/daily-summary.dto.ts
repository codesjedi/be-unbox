import { ApiProperty } from '@nestjs/swagger';

export class DailySummaryDto {
  @ApiProperty({
    example: new Date(),
    required: true,
  })
  date: Date;
}
