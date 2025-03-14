import { Permission as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsString } from 'class-validator';

export class Permission implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the permission',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Name of the role', example: 'Admin' })
  @IsString()
  name: string;
}
