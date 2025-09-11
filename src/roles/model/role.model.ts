import { Role as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsDate, IsString, IsBoolean } from 'class-validator';
import { RolePermission } from './role-permissions.model';

export class Role implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the role',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Name of the role', example: 'Admin' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Is the role admin', example: true })
  @IsBoolean()
  isAdmin: boolean;

  @ApiProperty({
    description: 'Date when the role was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the role was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({
    description: 'Permissions associated with the role',
    type: [RolePermission],
  })
  rolePermissions: RolePermission[];
}
