import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsNotEmpty, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateHolidayDto {
  @ApiProperty({
    description: 'Fecha del día festivo (solo fecha, sin hora)',
    example: '2024-12-25',
    type: String,
  })
  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  date: Date;

  @ApiProperty({
    description: 'Nombre del día festivo',
    example: 'Navidad',
  })
  @IsString()
  @IsNotEmpty()
  name: string;
}

