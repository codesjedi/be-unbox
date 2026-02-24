import { ApiProperty } from '@nestjs/swagger';

export class RatesListDto {
  @ApiProperty({ required: false })
  referralId?: string;

  @ApiProperty({ required: false, example: '2026-01-01' })
  from?: string;

  @ApiProperty({ required: false, example: '2026-12-31' })
  to?: string;
}
