import { Package } from '../models/package.model';
import { OmitType } from '@nestjs/swagger';

export class CreatePackageDto extends OmitType(Package, [
  'id',
  'createdAt',
  'updatedAt',
  'user',
  'store',
  'notified',
  'invoiceId',
  'sold',
]) {}
