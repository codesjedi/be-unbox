import { OmitType } from '@nestjs/swagger';
import { Role } from '../model/role.model';

export class CreateRoleDto extends OmitType(Role, [
  'id',
  'createdAt',
  'updatedAt',
]) {}
