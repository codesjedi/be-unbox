import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class LogoutResponseDto {
  @ApiProperty({ example: 'Logged out successfully' })
  @IsString()
  message: string;
}
