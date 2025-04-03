import { Store as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsDate, IsUUID } from 'class-validator';

export class Store implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the store',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'Name of the store',
    example: 'Central store',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 12.3456,
  })
  @IsNumber()
  latitude: number;

  @ApiProperty({
    example: 12.3456,
  })
  @IsNumber()
  longitude: number;

  @ApiProperty({
    description: 'Date when the store was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the store was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;
}
