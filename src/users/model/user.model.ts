import {
  User as DbType,
  DiscoveryMethod,
  DocumentType,
  FeeType,
  Gender,
  UserFee,
} from '@prisma/client';
import { Role } from 'src/roles/model/role.model';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsUUID,
  IsDate,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Referral } from 'src/referrals/models/referral.model';
import { City } from 'src/zones/models/city.model';

export class User implements DbType {
  @ApiProperty({
    description: 'Unique identifier for the user',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ description: 'First name of the user', example: 'John' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Last name of the user', example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'User UB-Code', example: 'UB00001' })
  @IsString()
  code: string;

  @ApiProperty({
    example: 'UBXXXXX Name Lastname',
  })
  fullName: string;

  @ApiProperty({ description: 'User document number', example: '123456789' })
  @IsString()
  document: string;

  @ApiProperty({
    description: 'User document type',
    example: 'RUC',
  })
  documentType: DocumentType;

  @ApiProperty({
    description: 'Fee type linked to the user. Default is STANDARD',
  })
  feeType: FeeType;

  @ApiProperty({
    description: 'Gender of the user',
    example: 'MALE',
  })
  gender: Gender;

  @ApiProperty()
  cityId: string;

  @ApiProperty({
    description: 'Country code related to the user phone',
    example: '595',
  })
  countryCode: string;

  @ApiProperty({
    description: 'Phone number (without country code)',
    example: '595991222333',
  })
  phone: string;

  @ApiProperty({
    description: 'BirthDate of the user',
    example: '2003-03-27T00:00:00.000Z',
  })
  @IsDate()
  birthDate: Date;

  @ApiProperty({ description: 'Username of the user', example: 'johndoe' })
  @IsString()
  username: string;

  @ApiProperty({
    description: 'Email address of the user',
    example: 'johndoe@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Password of the user',
    example: 's3cur3P4swword',
  })
  @IsString()
  password: string;

  @ApiProperty({
    description: 'Role ID of the user',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  roleId: string;

  @ApiProperty({
    description: 'Group ID of the user',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
    nullable: true,
  })
  @IsUUID()
  @IsOptional()
  groupId: string | null;

  @ApiProperty({
    description: 'Enable automatic delivery when package reaches IN_DEPOSIT',
    example: false,
  })
  @IsBoolean()
  @IsOptional()
  autoDeliveryEnabled: boolean;

  @ApiProperty({
    description: 'Preferred address for automatic delivery',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
    nullable: true,
  })
  @IsUUID()
  @IsOptional()
  autoDeliveryAddressId: string | null;

  @ApiProperty({
    description: 'Start hour for automatic delivery window (0-23)',
    example: 9,
    required: false,
    nullable: true,
  })
  @IsInt()
  @Min(0)
  @Max(23)
  @IsOptional()
  autoDeliveryScheduleStartHour: number | null;

  @ApiProperty({
    description: 'End hour for automatic delivery window (0-23)',
    example: 18,
    required: false,
    nullable: true,
  })
  @IsInt()
  @Min(0)
  @Max(23)
  @IsOptional()
  autoDeliveryScheduleEndHour: number | null;

  @ApiProperty({
    description: 'How the user knows about the app',
    example: 'SOCIAL_MEDIA',
  })
  discoveryMethod: DiscoveryMethod;

  @ApiProperty({
    description: 'Id of the referral',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  referralId: string;

  @ApiProperty({
    type: Referral,
  })
  referral: Referral;

  @ApiProperty({
    description: 'Refresh token of the user',
    example: 'hashed-value',
  })
  refreshToken: string;

  @ApiProperty()
  resetPasswordToken: string;

  @ApiProperty()
  resetPasswordExpires: Date;

  @ApiProperty({ type: Role })
  role: Role;

  @ApiProperty({ type: City })
  city: City;

  // TODO: Add userFees type when the model is created
  @ApiProperty({})
  userFees: UserFee[];

  @ApiProperty({
    description: 'Date when the user was created',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the user was last updated',
    example: '2024-03-07T12:34:56.789Z',
  })
  @IsDate()
  updatedAt: Date;

  @ApiProperty({
    description: 'Whether the user account is active',
    example: true,
  })
  active: boolean;
}
