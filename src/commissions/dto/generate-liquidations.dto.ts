import { ApiProperty } from '@nestjs/swagger';

export class GenerateLiquidationsDto {
  @ApiProperty({ example: '2026-02' })
  month: string;

  @ApiProperty({ required: false })
  referralId?: string;
}
