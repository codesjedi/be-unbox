import {
  Sale as dbType,
  CommissionCurrency,
  ReferralCommissionState,
  SaleTerms,
} from '@prisma/client';
import { User } from 'src/users/model/user.model';
import { Package } from 'src/packages/models/package.model';
import { ApiProperty } from '@nestjs/swagger';

export class Sale implements dbType {
  @ApiProperty({
    description: 'Unique identifier for the sale',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Id of the "customer"',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: 'Id of the user who created the sale',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  createdBy: string;

  @ApiProperty({
    description: 'Total weight of the sale (kg)',
    example: 2.1,
  })
  weight: number;

  @ApiProperty({
    description: 'Is the sale paid?',
    example: true,
  })
  paid: boolean;

  @ApiProperty({
    description: 'Date when the sale was paid',
    example: '2024-03-07T12:34:56.789Z',
  })
  paidAt: Date;

  @ApiProperty({
    description: '(CASH or CREDIT)',
    example: SaleTerms.CASH,
  })
  saleTerms: SaleTerms;

  @ApiProperty({
    description: 'Amount of the sale (USD)',
    example: 123.45,
  })
  amount: number;

  @ApiProperty({
    description: 'Exchange rate for the sale (USD to PYG)',
    example: 123.45,
  })
  exchange: number;

  @ApiProperty({
    description: 'Commission for the sale (USD)',
    example: 12.34,
  })
  referralCommission: number;

  @ApiProperty({
    description: 'Commission for the sale (USD)',
    example: 12.34,
  })
  creditDays: number;

  @ApiProperty({
    description: 'Exonerated IVA?',
    example: false,
  })
  exoneratedIva: boolean;

  @ApiProperty({
    description: 'Is commission paid to referrer?',
    example: 'PAID',
  })
  commissionState: ReferralCommissionState;

  @ApiProperty({
    description: 'Referral linked to commission snapshot',
    required: false,
  })
  commissionReferralId: string;

  @ApiProperty({
    description: 'Applied commission rate per kg snapshot',
    required: false,
  })
  commissionRatePerKg: number;

  @ApiProperty({
    description: 'Commission currency',
    enum: CommissionCurrency,
  })
  commissionCurrency: CommissionCurrency;

  @ApiProperty({
    description: 'Date when commission snapshot was calculated',
    required: false,
  })
  commissionCalculatedAt: Date;

  @ApiProperty({
    type: User,
  })
  user: User;

  @ApiProperty({
    type: User,
  })
  createdByUser: User;

  @ApiProperty({
    type: [Package],
  })
  salePackages: Package[];

  @ApiProperty()
  extraItems: any[];

  @ApiProperty()
  payments: any[];

  @ApiProperty({
    description: 'Date when the sale was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the sale was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  updatedAt: Date;
}
