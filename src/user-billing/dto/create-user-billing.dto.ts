import { OmitType } from '@nestjs/swagger';
import { UserBilling } from '../model/user-billing.model';

export class CreateUserBillingDto extends OmitType(UserBilling, [
  'id',
  'createdAt',
  'updatedAt',
  'user',
]) {}
