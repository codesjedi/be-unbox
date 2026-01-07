import {
  Delivery as dbType,
  DeliveryPaymentStates,
  DeliveryStates,
} from '@prisma/client';
import { UserAddress } from 'src/user-address/model/user-address.model';
import { DeliveryProvider } from './delivery-provider.model';
import { ApiProperty } from '@nestjs/swagger';

export class Delivery implements dbType {
  @ApiProperty({
    description: 'Unique identifier for the delivery',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Id of the provider',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  providerId: string;

  @ApiProperty({
    description: 'Id of the user address',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userAddressId: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  invoiceId: string;

  @ApiProperty()
  trackingId: string;

  @ApiProperty({ description: 'Description of the delivery' })
  description: string;

  @ApiProperty({
    description: 'Programed date for the delivery',
    example: '2024-03-07T12:34:56.789Z',
  })
  scheduleDate: Date;

  @ApiProperty({
    description: 'Time range for the delivery',
    example: '2024-03-07T12:00:00.000Z',
  })
  scheduleStartTime: Date;

  @ApiProperty({
    description: 'Time range for the delivery',
    example: '2024-03-07T16:00:00.000Z',
  })
  scheduleEndTime: Date;

  @ApiProperty({
    description: 'Cost of the delivery',
    example: 2,
  })
  cost: number;

  @ApiProperty({
    description: 'Amount to pay for the delivery (USD)',
    example: 2.5,
  })
  deliveryAmount: number;

  @ApiProperty({
    description: 'Amount to pay for delivery items (USD)',
    example: 20,
  })
  itemsAmount: number;

  @ApiProperty({
    description: 'deliveryAmount + itemsAmount',
    example: 22.5,
  })
  totalAmount: number;

  @ApiProperty({
    description: 'Is the delivery payment verified',
    example: false,
  })
  paymentVerified: boolean;

  @ApiProperty({
    description: 'USD to PYG exchange at creation time',
    example: 8120,
  })
  exchange: number;

  @ApiProperty({
    description: 'User paid for the delivery',
    example: DeliveryPaymentStates.PAID,
  })
  userPayment: DeliveryPaymentStates;

  @ApiProperty({
    description: 'Do we need to pay to the delivery provider?',
    example: DeliveryPaymentStates.PENDING,
  })
  deliveryPayment: DeliveryPaymentStates;

  @ApiProperty({
    description: 'Date when the delivery was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Status of the delivery',
    example: DeliveryStates.REQUESTED,
  })
  status: DeliveryStates;

  @ApiProperty({
    type: UserAddress,
  })
  userAddress: UserAddress;

  @ApiProperty({
    type: DeliveryProvider,
  })
  provider: DeliveryProvider;
}
