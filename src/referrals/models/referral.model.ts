import { Referral as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsUUID } from 'class-validator';

export class Referral implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the referral',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'Name of the referral',
    example: 'John Doe',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Commission per kg',
    example: 1,
  })
  @IsNumber()
  commissionPerKg: number;

  @ApiProperty({
    description: 'Date when the referral was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the referral was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  updatedAt: Date;
}
