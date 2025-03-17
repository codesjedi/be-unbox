import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Role } from '../model/role.model';

export class GetRoleDto extends OmitType(Role, ['id', 'rolePermissions']) {
  @ApiProperty({
    description: 'List of Permissions names associated with the role',
    example: ['PERMISSION_1', 'PERMISSION_2'],
  })
  permissions: string[];
}
