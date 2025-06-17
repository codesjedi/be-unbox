import { OmitType } from '@nestjs/swagger';
import { User } from '../model/user.model';

export class UserListResponse extends OmitType(User, [
  'password',
  'role',
  'refreshToken',
  'userFees',
]) {}
