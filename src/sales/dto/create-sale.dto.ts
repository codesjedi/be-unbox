import { Currency, PaymentMethod } from '@prisma/client';
import { Sale } from '../model/sale.model';
import { ApiProperty, OmitType } from '@nestjs/swagger';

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

  @ApiProperty({})
  paymentsDetail: {
    method: PaymentMethod;
    amount: number;
  }[];

  @ApiProperty({})
  others: {
    priceUsd: number;
    description: string;
  }[];
}
