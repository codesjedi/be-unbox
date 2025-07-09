import { DocumentType, UserBillingData as DbType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsDate } from 'class-validator';
import { User } from 'src/users/model/user.model';

export class UserBilling implements DbType {
  @ApiProperty({
    description: 'Unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'User linked to billing data',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'Billing data label',
    example: 'Trabajo',
  })
  @IsString()
  name: string;

  email: string;

  @ApiProperty({
    description: 'Company name',
    example: 'Vextar E.A.S',
  })
  @IsString()
  companyName: string;

  @ApiProperty({
    description: 'Document type',
    example: 'RUC',
  })
  documentType: DocumentType;

  @ApiProperty({
    description: 'Document number',
    example: '123456789',
  })
  @IsString()
  document: string;

  @ApiProperty({
    description: 'Is this billing the default one?',
    example: true,
  })
  isDefault: boolean;

  @ApiProperty({
    description: 'Linked user data',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  user: User;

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
}
