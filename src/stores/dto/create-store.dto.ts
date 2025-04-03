import { OmitType } from '@nestjs/swagger';
import { Store } from '../models/store.model';

export class CreateStoreDto extends OmitType(Store, [
  'id',
  'createdAt',
  'updatedAt',
]) {}
