import { OmitType } from '@nestjs/swagger';
import { User } from '../model/user.model';

export class CreateUserDto extends OmitType(User, [
  'id',
  'code',
  'createdAt',
  'updatedAt',
  'role',
  'referral',
  'userFees',
  'refreshToken',
  'fullName',
  'city',
  'resetPasswordExpires',
  'resetPasswordToken',
]) {}
