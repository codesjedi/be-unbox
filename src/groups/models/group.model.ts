import { Group as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsDate, IsString, IsOptional } from 'class-validator';

export class Group implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the group',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'Name of the group', example: 'Grupo A' })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Description of the group',
    example: 'Grupo de usuarios de la zona norte',
    required: false,
  })
  @IsString()
  @IsOptional()
  description: string | null;

  @ApiProperty({
    description: 'Date when the group was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the group was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;
}

