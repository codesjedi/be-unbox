import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class AutoDeliverySettingsDto {
  @ApiProperty({
    example: false,
    description: 'Enable automatic delivery when package reaches IN_DEPOSIT',
  })
  @IsBoolean()
  autoDeliveryEnabled: boolean;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    nullable: true,
    required: false,
  })
  @IsUUID()
  @IsOptional()
  autoDeliveryAddressId?: string | null;

  @ApiProperty({
    example: 9,
    nullable: true,
    required: false,
    description: 'Start hour (0-23)',
  })
  @IsInt()
  @Min(0)
  @Max(23)
  @IsOptional()
  autoDeliveryScheduleStartHour?: number | null;

  @ApiProperty({
    example: 18,
    nullable: true,
    required: false,
    description: 'End hour (0-23)',
  })
  @IsInt()
  @Min(0)
  @Max(23)
  @IsOptional()
  autoDeliveryScheduleEndHour?: number | null;
}

export class AutoDeliverySettingsResponseDto {
  @ApiProperty({
    example: false,
  })
  autoDeliveryEnabled: boolean;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    nullable: true,
  })
  autoDeliveryAddressId: string | null;

  @ApiProperty({
    example: 9,
    nullable: true,
  })
  autoDeliveryScheduleStartHour: number | null;

  @ApiProperty({
    example: 18,
    nullable: true,
  })
  autoDeliveryScheduleEndHour: number | null;
}
