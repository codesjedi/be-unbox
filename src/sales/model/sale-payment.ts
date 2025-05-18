import { Currency, SalePayment as dbType } from '@prisma/client';

export class SalePayment implements dbType {
  id: string;
  saleId: string;
  amount: number;
  currency: Currency;
  verified: boolean;
  date: Date;
}
