import { Invoice } from '../model/invoice.model';
import { OmitType, PartialType } from '@nestjs/swagger';

export class UpdateInvoiceDto extends PartialType(
  OmitType(Invoice, [
    'id',
    'number',
    'createdAt',
    'updatedAt',
    'userId',
    'user',
  ]),
) {}
