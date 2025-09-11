import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Role } from '../model/role.model';
import { ArrayMinSize } from 'class-validator';

export class CreateRoleDto extends OmitType(Role, [
  'id',
  'createdAt',
  'updatedAt',
  'rolePermissions',
  'isAdmin',
]) {
  @ApiProperty({
    description: 'Permissions associated with the role',
    example: [
      '123e4567-e89b-12d3-a456-426614174000',
      '456e4567-e89b-12d3-a456-426614174245',
    ],
  })
  @ArrayMinSize(1)
  permissions: string[];
}
