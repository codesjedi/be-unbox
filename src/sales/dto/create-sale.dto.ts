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
  'scheduleStartTime',
  'scheduleEndTime',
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

  @ApiProperty({
    description:
      'Fecha programada para el delivery. Cuando requestedByCustomer=true, debe ser un día hábil (lunes-sábado, excluyendo días festivos). Si la fecha no es día hábil, se ajustará automáticamente al siguiente día hábil. Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T00:00:00.000Z',
  })
  scheduleDate: Date;

  @ApiProperty({
    description:
      'Hora de inicio del rango de entrega. Requerido cuando requestedByCustomer=true. Rangos permitidos: Lunes-Viernes: 9:00 AM - 6:00 PM (18:00), Sábados: 9:00 AM - 12:00 PM (12:00). Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T09:00:00.000Z',
    required: false,
  })
  scheduleStartTime?: Date;

  @ApiProperty({
    description:
      'Hora de fin del rango de entrega. Requerido cuando requestedByCustomer=true. Rangos permitidos: Lunes-Viernes: 9:00 AM - 6:00 PM (18:00), Sábados: 9:00 AM - 12:00 PM (12:00). Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T18:00:00.000Z',
    required: false,
  })
  scheduleEndTime?: Date;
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
  'commissionReferralId',
  'commissionRatePerKg',
  'commissionCurrency',
  'commissionCalculatedAt',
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

  @ApiProperty({
    description:
      'Indica si la solicitud es realizada por el cliente (autogestión). Cuando es true, se aplican validaciones especiales: la fecha de entrega debe ser día hábil (lunes-sábado, excluyendo días festivos) y los horarios deben estar en los rangos permitidos. Si la fecha no es día hábil, se ajustará automáticamente al siguiente día hábil.',
    example: true,
  })
  requestedByCustomer: boolean;
}
