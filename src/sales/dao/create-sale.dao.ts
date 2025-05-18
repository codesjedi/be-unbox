import { OmitType } from '@nestjs/swagger';
import { Sale } from '../model/sale.model';

export class CreateSaleDao extends OmitType(Sale, [
  'id',
  'userId',
  'createdBy',
  'createdAt',
  'updatedAt',
  'createdByUser',
  'salePackages',
  'extraItems',
  'payments',
]) {}
