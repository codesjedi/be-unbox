import { OmitType } from '@nestjs/swagger';
import { UserAddress } from '../model/user-address.model';

export class CreateUserAddressDto extends OmitType(UserAddress, [
  'id',
  'createdAt',
  'updatedAt',
]) {}
