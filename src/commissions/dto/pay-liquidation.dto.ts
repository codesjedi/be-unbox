import { ApiProperty } from '@nestjs/swagger';

export class PayLiquidationDto {
  @ApiProperty({ required: false })
  notes?: string;
}
