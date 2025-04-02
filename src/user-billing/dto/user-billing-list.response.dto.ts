import { OmitType } from '@nestjs/swagger';
import { UserBilling } from '../model/user-billing.model';

export class UserBillingListDto extends OmitType(UserBilling, ['user']) {}
