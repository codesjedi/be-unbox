import { ApiProperty } from '@nestjs/swagger';
import { UserListDto } from 'src/users/dto/user-list.dto';

export class SignInResponseDto {
  @ApiProperty({ description: 'JWT Access Token' })
  accessToken: string;

  @ApiProperty({ description: 'JWT Refresh Token' })
  refreshToken: string;

  @ApiProperty({ type: UserListDto })
  user: UserListDto;
}
