import { Invoice } from '../model/invoice.model';
import { OmitType } from '@nestjs/swagger';

export class CreateInvoiceDto extends OmitType(Invoice, [
  'id',
  'lote',
  'number',
  'cdc',
  'total',
  'totalIva',
  'subIva10',
  'subExenta',
  'status',
  'statusCode',
  'statusMessage',
  'xmlgenParams',
  'xml',
  'createdAt',
  'updatedAt',
  'user',
]) {}
