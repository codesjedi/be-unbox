import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsDate, IsNumber, IsString, IsUUID } from 'class-validator';

export class GenerateInvoiceDto {
  @ApiProperty({
    description: 'Billing data uuid',
    example: 'f22a70de-1384-437a-b16f-9ae97a72b4ad',
  })
  @IsUUID()
  billingId: string;

  @ApiProperty()
  @IsDate()
  date: Date;

  @ApiProperty()
  @IsString()
  currency: string;

  @ApiProperty()
  @IsNumber()
  exchange: number;

  @ApiProperty()
  isCredit: boolean;

  @ApiProperty({
    required: false,
  })
  dueDays?: number;

  @ApiProperty({
    required: false,
  })
  exoneratedIva?: boolean;

  @ApiProperty({
    description: 'Array of packages ids',
    example: [
      '59d1dcfc-5902-41ff-a5e2-872333ecfcbc',
      '469d1b13-91f5-437b-b30b-94a2c3bf3f8a',
    ],
  })
  @IsArray()
  packages: string[];

  @ApiProperty({
    description: 'Array of extra items ids',
    example: ['4963eaf4-e7e4-4fb7-a70c-09714ab223ad'],
  })
  @IsArray()
  extraItems: string[];

  @ApiProperty({
    description: 'Array of deliveries ids',
    example: ['351db475-2eb2-4203-b1d5-fe7e1bb41594'],
  })
  @IsArray()
  deliveries: string[];
}
