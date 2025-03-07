import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SignInDto {
  @ApiProperty({ example: 'admin@vextar.lat' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  password: string;
}
