import { UserFee as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsDate, IsBoolean, IsNumber } from 'class-validator';

import { User } from 'src/users/model/user.model';

export class UserFee implements DbType {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  userId: string;

  @ApiProperty()
  @IsUUID()
  providerId: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  createdBy: string;

  @ApiProperty({
    example: 20.18,
  })
  @IsNumber()
  normalFee: number;

  @ApiProperty({
    example: 21.58,
  })
  @IsNumber()
  extraFee: number;

  @ApiProperty({
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()

  validFrom: Date;

  @ApiProperty({
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  validTo: Date;

  @ApiProperty({
    example: true,
  })
  @IsBoolean()
  valid: boolean;

  @ApiProperty({
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({
    type: User,
  })
  user: User;

  @ApiProperty({
    type: User,
  })
  creator: User;
}
