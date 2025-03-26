import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SignUpDto {
  @ApiProperty({ example: 'Vextar' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'EAS' })
  @IsString()
  @MinLength(2)
  lastName: string;

  @ApiProperty({ example: 'admin@vextar.lat' })
  @IsString()
  email: string;

  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  repeatPassword: string;
}
