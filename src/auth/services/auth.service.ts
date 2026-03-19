import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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

import {
  EmailFlowType,
  EmailTriggerSource,
  FeeType,
  Setting,
  User,
} from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { Permissions } from '../types/permissions.enum';
import { MailService } from 'src/mail/mail.service';

import { randomInt } from 'crypto';

@Injectable()
export class AuthService {
  defaultRole!: string;

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
    private usersService: UsersService,
    private hashService: HashService,
    private mailService: MailService,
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

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { username: email.trim().toLowerCase() },
    });

    if (!user) return;

    const otp = randomInt(100000, 999999).toString();

    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: otp,
        resetPasswordExpires: expires,
      },
    });

    await this.mailService.sendMail(user.username, 'verification-code', user, {
      otp,
      userId: user.id,
      flowType: EmailFlowType.FORGOT_PASSWORD,
      triggerSource: EmailTriggerSource.AUTH,
    });
  }

  async validateOtp(
    email: string,
    otp: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.prisma.user.findFirst({
      where: {
        username: email.trim().toLowerCase(),
        resetPasswordToken: otp,
        resetPasswordExpires: {
          gte: new Date(),
        },
      },
    });

    if (!user) {
      throw new BadRequestException('OTP code is invalid or expired');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    const payload = { id: user.id, purpose: 'reset-password' };
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '10m',
    });

    return { accessToken };
  }

  async resetPassword(userId: string, newPass: string): Promise<void> {
    const hashedPassword = this.hashService.createHash(newPass);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  async validateUser(identifier: string, password: string) {
    const normalized = identifier.trim();
    let user = null;

    // Detectar tipo de identificador y buscar usuario
    if (normalized.includes('@')) {
      // Es email
      user = await this.usersService.findByUsername(normalized.toLowerCase());
    } else {
      // Verificar si es código UB (formato: UB + 5 dígitos)
      const ubCodePattern = /^UB\d{5}$/i;
      if (ubCodePattern.test(normalized)) {
        user = await this.usersService.findByCode(normalized);
      } else {
        // Fallback: tratar como email (compatibilidad con comportamiento actual)
        user = await this.usersService.findByUsername(normalized.toLowerCase());
      }
    }

    if (!user) {
      throw new NotFoundException(`User not found`);
    }

    const isMatch = this.hashService.checkHash(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Incorrect Password');
    }

    if (!user.active) {
      throw new ForbiddenException('Account is disabled');
    }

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

    // Validar documento único
    const existingByDocument = await this.prisma.user.findFirst({
      where: { document: data.document.trim() },
    });
    if (existingByDocument) {
      throw new ConflictException(
        'Ya existe un usuario con este número de documento',
      );
    }

    const user: CreateUserDto = {
      ...data,
      feeType: FeeType.STANDARD,
      roleId: this.defaultRole,
      autoDeliveryEnabled: false,
      autoDeliveryAddressId: null,
      autoDeliveryScheduleStartHour: null,
      autoDeliveryScheduleEndHour: null,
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
    const currentUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { active: true },
    });

    if (!currentUser?.active) {
      throw new ForbiddenException('Account is disabled');
    }

    const payload = this.generatePayload(user);
    await this.usersService.updateRefreshToken(user.id, payload.refreshToken);
    return payload;
  }

  async logout(userId: string) {
    await this.usersService.updateRefreshToken(userId, null);
  }
}
