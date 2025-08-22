import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { HashService } from '@common/services/hash.service';
import { UsersService } from 'src/users/users.service';
import { SignInDto } from '../dtos/sign-in.dto';
import { UserListResponse } from 'src/users/dto/user-list.response';
import { SignUpDto } from '../dtos/sign-up.dto';
import { CreateUserDto } from 'src/users/dto/create-user.dto';

import { FeeType, Setting, User } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { Permissions } from '../types/permissions.enum';

@Injectable()
export class AuthService {
  defaultRole!: string;

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
    private usersService: UsersService,
    private hashService: HashService,
  ) {
    this.prisma.globalSetting
      .findFirst({
        where: { key: Setting.DEFAULT_ROLE },
      })
      .then((setting) => {
        this.defaultRole = setting.value;
      })
      .catch(() => {
        throw new Error('FATAL: no default role found');
      });
  }

  async validateUser(username: string, password: string) {
    const user = await this.usersService.findByUsername(username.toLowerCase());
    if (!user) throw new NotFoundException(`User not found`);

    const isMatch = this.hashService.checkHash(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Incorrect Password');
    return user;
  }

  async userCan(user: User, permission: Permissions) {
    const rolePermission = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: permission },
      },
    });

    if (!rolePermission) return false;
    return true;
  }

  async signUp(data: SignUpDto) {
    if (data.password !== data.repeatPassword)
      throw new BadRequestException('Passwords does not match');

    data.repeatPassword = undefined;
    data.username = data.username.toLowerCase();

    const checkUser = await this.usersService.findByUsername(data.email);
    if (checkUser) throw new ConflictException('User already exists');

    const user: CreateUserDto = {
      ...data,
      feeType: FeeType.STANDARD,
      roleId: this.defaultRole,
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

  private generatePayload(user: UserListResponse) {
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

  async refreshToken(user: UserListResponse) {
    const payload = this.generatePayload(user);
    await this.usersService.updateRefreshToken(user.id, payload.refreshToken);
    return payload;
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
  }
}
