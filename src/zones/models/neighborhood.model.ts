import { ApiProperty } from '@nestjs/swagger';
import { Neighborhood as DbType } from '@prisma/client';
import { IsUUID } from 'class-validator';

export class Neighborhood implements DbType {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'Name of the zone',
    example: 'Department name: Central, Concepcion ....',
  })
  name: string;

  @ApiProperty({
    description: 'City linked to neighborhood',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  cityId: string;

  @ApiProperty({
    description: 'Neighborhood code',
    example: 'XXXXX',
  })
  code: string;
}
