import { Currency, PaymentMethod } from '@prisma/client';
import { Sale } from '../model/sale.model';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Delivery } from 'src/deliveries/models/delivery.model';

export class SalePackage {
  @ApiProperty({
    description: 'Package id',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Package fee',
    example: 20.5,
  })
  fee: number;

  @ApiProperty({
    description: 'Package weight (kg)',
    example: 2.1,
  })
  weight: number;

  @ApiProperty({
    description: 'Package amount',
    example: 43.05,
  })
  priceUsd: number;

  @ApiProperty({
    description: 'Package description',
    example: 'Package description',
  })
  description: string;

  @ApiProperty()
  metadata: { exchange: number };
}

export class City {
  @ApiProperty({
    description: 'City id',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'City name',
    example: 'Asuncion',
  })
  name: string;
}

export class SaleDelivery extends OmitType(Delivery, [
  'id',
  'provider',
  'userAddress',
  'userPayment',
  'deliveryPayment',
  'status',
  'deliveryAmount',
  'itemsAmount',
  'totalAmount',
]) {
  @ApiProperty({
    type: City,
  })
  city: City;

  @ApiProperty({
    example: 2.5,
  })
  amount: number;

  @ApiProperty({
    example: 1.5,
  })
  cost: number;
}

export class SalePayment {
  @ApiProperty({
    description: 'Payment method',
    example: PaymentMethod.CARD,
  })
  method: PaymentMethod;

  @ApiProperty({
    description: 'Paid amount (Currency is selected on sale)',
    example: 20000,
  })
  amount: string;
}

export class SaleExtraItem {
  @ApiProperty({
    description: 'Item description',
    example: 'Item description',
  })
  description: string;

  @ApiProperty({
    description: 'Item amount (USD)',
    example: 3.5,
  })
  priceUsd: number;
}

export class CreateSaleDto extends OmitType(Sale, [
  'id',
  'user',
  'createdBy',
  'createdAt',
  'updatedAt',
  'createdByUser',
  'referralCommission',
  'commissionState',
  'salePackages',
  'extraItems',
  'payments',
]) {
  @ApiProperty({
    example: 'PYG | USD',
  })
  currency: Currency;

  @ApiProperty({
    description: 'packages id list',
    type: [SalePackage],
  })
  packages: SalePackage[];

  @ApiProperty({
    type: SaleDelivery,
  })
  delivery?: SaleDelivery;

  @ApiProperty({
    type: [SalePayment],
  })
  paymentsDetail: SalePayment[];

  @ApiProperty({
    type: [SaleExtraItem],
  })
  others: SaleExtraItem[];

  @ApiProperty()
  requestedByCustomer: boolean;
}
