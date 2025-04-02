import { ApiProperty } from '@nestjs/swagger';
import { City as DbType } from '@prisma/client';
import { IsUUID } from 'class-validator';

export class City implements DbType {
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
    description: 'Zone linked to city',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  zoneId: string;
}
