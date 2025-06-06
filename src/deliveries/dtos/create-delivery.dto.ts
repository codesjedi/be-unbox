import { Delivery } from '../models/delivery.model';
import { ApiProperty, OmitType } from '@nestjs/swagger';

export class CreateDeliveryDto extends OmitType(Delivery, [
  'id',
  'provider',
  'userAddress',
  'status',
  'exchange',
  'invoiceId',
]) {
  @ApiProperty({
    description: 'Packages ids',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
  })
  packages: string[];
}
