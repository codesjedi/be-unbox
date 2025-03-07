import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { HashService } from '@common/services/hash.service';
import { UsersService } from 'src/users/users.service';
import { SignInDto } from '../dtos/sign-in.dto';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private hashService: HashService,
  ) {}

  async validateUser(username: string, password: string) {
    const user = await this.usersService.findByUsername(username);
    if (!user) throw new NotFoundException(`User not found`);

    const isMatch = this.hashService.checkHash(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Incorrect Password');
    return user;
  }

  async generateJWT(signInDto: SignInDto) {
    const user = await this.validateUser(
      signInDto.username,
      signInDto.password,
    );

    const { password, createdAt, updatedAt, ...customerWithoutSensitiveData } =
      user;

    return {
      accessToken: this.jwtService.sign(customerWithoutSensitiveData, {
        expiresIn: process.env.JWT_EXPIRES_IN,
      }),
      user: customerWithoutSensitiveData,
    };
  }
}
