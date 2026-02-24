import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { CommissionLiquidationStatus } from '@prisma/client';

export class CommissionsListDto extends PaginationDto {
  @ApiProperty({ required: false, example: '2026-01' })
  fromMonth?: string;

  @ApiProperty({ required: false, example: '2026-03' })
  toMonth?: string;

  @ApiProperty({ required: false })
  referralId?: string;

  @ApiProperty({ required: false })
  sellerId?: string;

  @ApiProperty({ required: false, enum: CommissionLiquidationStatus })
  status?: CommissionLiquidationStatus;
}
