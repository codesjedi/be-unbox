import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class CreateReferralDto {
  @ApiProperty({
    description: 'Name of the referral',
    example: 'Expo Logistica 2026',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Commission per kg',
    example: 1,
  })
  @IsNumber()
  commissionPerKg: number;
}
