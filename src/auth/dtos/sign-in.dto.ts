import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SignInDto {
  @ApiProperty({
    example: 'admin@vextar.lat',
    description:
      'Email o código UB (formato: UB00001 a UB99999). El sistema detecta automáticamente el tipo.',
  })
  @IsString()
  username: string;

  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  password: string;
}
