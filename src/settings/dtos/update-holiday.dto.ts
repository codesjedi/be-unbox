import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateHolidayDto {
  @ApiProperty({
    description: 'Fecha del día festivo (solo fecha, sin hora)',
    example: '2024-12-25',
    type: String,
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  date?: Date;

  @ApiProperty({
    description: 'Nombre del día festivo',
    example: 'Navidad',
    required: false,
  })
  @IsString()
  @IsOptional()
  name?: string;
}

