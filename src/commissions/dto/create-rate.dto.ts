import { ApiProperty } from '@nestjs/swagger';

export class CreateRateDto {
  @ApiProperty()
  referralId: string;

  @ApiProperty({ example: 1 })
  commissionPerKg: number;

  @ApiProperty({ example: '2026-02-01' })
  validFrom: string;

  @ApiProperty({ example: '2026-02-29' })
  validTo: string;
}
