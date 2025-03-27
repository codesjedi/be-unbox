import { ApiProperty, OmitType } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { CreateUserDto } from 'src/users/dto/create-user.dto';

export class SignUpDto extends OmitType(CreateUserDto, ['feeType', 'roleId']) {
  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'adminp4ss' })
  @IsString()
  @MinLength(8)
  repeatPassword: string;
}
