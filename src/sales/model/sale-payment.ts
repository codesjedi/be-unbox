import { Currency, SalePayment as dbType, PaymentMethod } from '@prisma/client';

export class SalePayment implements dbType {
  id: string;
  saleId: string;
  method: PaymentMethod;
  amount: number;
  currency: Currency;
  verified: boolean;
  date: Date;
}
