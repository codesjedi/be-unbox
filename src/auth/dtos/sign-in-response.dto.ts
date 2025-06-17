import { ApiProperty } from '@nestjs/swagger';
import { UserListResponse } from 'src/users/dto/user-list.response';

export class SignInResponseDto {
  @ApiProperty({ description: 'JWT Access Token' })
  accessToken: string;

  @ApiProperty({ description: 'JWT Refresh Token' })
  refreshToken: string;

  @ApiProperty({ type: UserListResponse })
  user: UserListResponse;
}
