import { Package as DbType, PackageStates } from '@prisma/client';
import { User } from 'src/users/model/user.model';
import { Store } from 'src/stores/models/store.model';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsDate,
  IsUUID,
  IsOptional,
} from 'class-validator';

export class Package implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the package',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'Tracking ID of the package',
    example: '123456789',
  })
  @IsString()
  trackingId: string;

  @ApiProperty({
    description: 'Description of the package',
    example: 'Package description',
  })
  @IsString()
  description: string;

  @ApiProperty({
    description: 'Status of the package',
    example: 'IN_DEPOSIT',
  })
  @IsString()
  status: PackageStates;

  @ApiProperty({
    description: 'Weight of the package (kg)',
    example: 2.1,
  })
  @IsNumber()
  weight: number;

  @ApiProperty({
    description: 'Invoice ID associated where the package is associated',
    example: 1,
  })
  invoiceId: number | null;

  @ApiProperty({
    description: 'Amount to pay for the package (USD)',
    example: 43.05,
  })
  @IsNumber()
  amount: number;

  @ApiProperty({
    description: 'Fee used to calculate the amount (USD)',
    example: 20.5,
  })
  @IsNumber()
  fee: number;

  @ApiProperty({
    description: 'USD to PYG exchange from when the package is created',
    example: 8100,
  })
  @IsNumber()
  exchange: number;

  @ApiProperty({
    description: 'Is delivery requested for this package',
    example: false,
  })
  delivery: boolean;

  @ApiProperty({
    description: 'Is the package paid',
    example: false,
  })
  paid: boolean;

  @ApiProperty({
    description: '?',
    example: '2024-03-07T12:34:56.789Z',
  })
  notified: boolean;

  @ApiProperty({
    description: 'Id of the package owner',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Id of the store where the package is',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  storeId: string;

  @ApiProperty({
    description: 'Id of the factura this package belongs to',
    example: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  facturaId: number | null;

  @ApiProperty({
    description: 'Date when the package was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the package was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({
    type: User,
  })
  user: User;

  @ApiProperty({
    type: Store,
  })
  store: Store;
}
