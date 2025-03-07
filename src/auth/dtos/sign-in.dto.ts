import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SignInDto {
  @ApiProperty({ example: 'admin@vextar.com' })
  @IsString()
  username: string;

  @ApiProperty({ example: '_adminp4ss' })
  @IsString()
  @MinLength(8)
  password: string;
}
