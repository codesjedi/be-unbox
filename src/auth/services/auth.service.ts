import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { HashService } from '@common/services/hash.service';
import { UsersService } from 'src/users/users.service';
import { SignInDto } from '../dtos/sign-in.dto';
import { UserListDto } from 'src/users/dto/user-list.dto';
import { SignUpDto } from '../dtos/sign-up.dto';
import { CreateUserDto } from 'src/users/dto/create-user.dto';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    @Inject(config.KEY) private configService: ConfigType<typeof config>,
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

  async signUp(data: SignUpDto) {
    if (data.password !== data.repeatPassword)
      throw new BadRequestException('Passwords does not match');

    const checkUser = await this.usersService.findByUsername(data.email);
    if (checkUser) throw new ConflictException('User already exists');

    const user: CreateUserDto = {
      name: data.name,
      lastName: data.lastName,
      password: data.password,
      username: data.email,
      email: data.email,
      roleId: this.configService.defaultRole,
    };

    await this.usersService.create(user);
    return {
      message: 'Signed up successfully',
    };
  }

  async generateJWT(signInDto: SignInDto) {
    const user = await this.validateUser(
      signInDto.username,
      signInDto.password,
    );

    const { password, refreshToken, ...userWithoutSensitiveData } = user;
    const payload = this.generatePayload(userWithoutSensitiveData);

    await this.usersService.updateRefreshToken(user.id, payload.refreshToken);
    return payload;
  }

  private generatePayload(user: UserListDto) {
    const refreshToken = this.jwtService.sign(
      { id: user.id },
      { expiresIn: process.env.JWT_EXPIRES_IN_REFRESH },
    );
    const accessToken = this.jwtService.sign(
      { id: user.id },
      { expiresIn: process.env.JWT_EXPIRES_IN },
    );

    return {
      accessToken,
      refreshToken,
      user,
    };
  }

  async refreshToken(user: UserListDto) {
    const payload = this.generatePayload(user);
    await this.usersService.updateRefreshToken(user.id, payload.refreshToken);
    return payload;
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
  }
}
