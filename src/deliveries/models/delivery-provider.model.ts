import { DeliveryProvider as dbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class DeliveryProvider implements dbType {
  @ApiProperty({
    description: 'Unique identifier for the delivery provider',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Name of the delivery provider',
    example: 'Delivery provider name',
  })
  name: string;

  @ApiProperty()
  customTracking: boolean;

  @ApiProperty({
    description: 'Date when the delivery provider was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the delivery provider was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  updatedAt: Date;
}
