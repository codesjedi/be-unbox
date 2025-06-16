import { ApiProperty } from '@nestjs/swagger';
import { DeliveryStates } from '@prisma/client';

export class ChangeDeliveryStatusDto {
  @ApiProperty()
  ids: string[];

  @ApiProperty({
    example: 'IN_TRANSIT | DELIVERED',
  })
  status: DeliveryStates;
}
