import { OmitType } from '@nestjs/swagger';
import { UserFee } from 'src/user-fees/models/user-fee.model';

export class CreateUserFeeDto extends OmitType(UserFee, [
  'id',
  'createdBy',
  'createdAt',
  'updatedAt',
  'user',
  'creator',
  'valid',
]) {}
