import { Invoice } from '../model/invoice.model';
import { OmitType } from '@nestjs/swagger';

export class CreateInvoiceDto extends OmitType(Invoice, [
  'id',
  'statusCode',
  'statusMessage',
  'createdAt',
  'updatedAt',
  'user',
  'establecimiento',
  'puntoExpedicion',
]) {}
