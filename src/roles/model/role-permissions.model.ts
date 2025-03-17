import { ApiProperty } from '@nestjs/swagger';
import { RolePermission as DbType } from '@prisma/client';
import { IsUUID } from 'class-validator';

export class RolePermission implements DbType {
  @ApiProperty({ type: String })
  @IsUUID()
  roleId: string;

  @ApiProperty({ type: String })
  @IsUUID()
  permissionId: string;
}
