import { ApiProperty } from '@nestjs/swagger';

export class CommissionDetailParamsDto {
  @ApiProperty({ example: '2026-02' })
  month: string;

  @ApiProperty()
  referralId: string;
}
