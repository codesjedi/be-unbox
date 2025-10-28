import { ApiProperty } from '@nestjs/swagger';
import { UserAddress as DbType } from '@prisma/client';
import { IsDate, IsNumber, IsString, IsUUID } from 'class-validator';

export class UserAddress implements DbType {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'Label of the address',
    example: 'My home | Office',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'User linked to address',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  userId: string;

  @ApiProperty({
    description: 'Zone linked to address',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  zoneId: string;

  @ApiProperty({
    description: 'City linked to address',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  cityId: string;

  @ApiProperty({
    description: 'Neighborhood linked to address',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  neighborhoodId: string;

  @ApiProperty({
    description: 'Streets',
    example: 'Calle 123',
  })
  @IsString()
  address: string;

  @ApiProperty({
    description: 'Hint',
    example: 'Red wall in front of ...',
  })
  @IsString()
  hint: string;

  @ApiProperty({
    description: 'Phone number (send with country code. Without +)',
    example: '595991222333',
  })
  @IsString()
  phone: string;

  @ApiProperty({
    description: 'Latitude',
    example: '12.3456789',
  })
  @IsNumber()
  latitude: number;

  @ApiProperty({
    description: 'Longitude',
    example: '12.3456789',
  })
  @IsNumber()
  longitude: number;

  @ApiProperty({
    description: 'Is this address the default one?',
    example: true,
  })
  isDefault: boolean;

  @ApiProperty({
    description: 'Is this address active?',
    example: true,
  })
  active: boolean;

  @ApiProperty({
    description: 'Date when the address was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the address was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;
}
