import {
  Invoice as dbType,
  InvoiceCurrencies,
  InvoiceStates,
} from '@prisma/client';

import { User } from 'src/users/model/user.model';

export class Invoice implements dbType {
  id: string;
  userId: string;
  number: number;
  lote: string;
  timbrado: string;
  cdc: string;
  document: string;
  companyName: string;
  total: number;
  totalIva: number;
  subIva10: number;
  subExenta: number;
  currency: InvoiceCurrencies;

  establecimiento: string;
  puntoExpedicion: string;

  status: InvoiceStates;
  statusMessage: string;
  statusCode: string;

  xmlgenParams: any;
  xml: string;

  createdAt: Date;
  updatedAt: Date;

  user: User;
}
