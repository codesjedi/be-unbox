import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { HashService } from 'src/common/services/hash.service';

@Injectable()
export class UsersRepository {
  private readonly includeFields = {
    referral: true,
    userAddresses: {
      select: {
        city: {
          select: {
            name: true,
          },
        },
      },
    },
    fees: {
      where: {
        valid: true,
        validFrom: { lte: new Date() },
        validTo: { gte: new Date() },
      },
      take: 1,
    },
  };

  constructor(
    private prisma: PrismaService,
    private hashService: HashService,
  ) {}

  async findAll() {
    return this.prisma.user.findMany({
      omit: {
        password: true,
        refreshToken: true,
      },
      include: this.includeFields,
      orderBy: [{ name: 'asc' }, { lastName: 'asc' }],
    });
  }

  async findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
      include: {
        referral: true,
        fees: true,
      },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      omit: {
        password: true,
        refreshToken: true,
      },
      include: this.includeFields,
    });
    return user;
  }

  async create(payload: CreateUserDto) {
    const { roleId, referralId, ...data } = payload;

    const userData = {
      ...data,
      role: {
        connect: {
          id: payload.roleId,
        },
      },
      password: this.hashService.createHash(data.password),
      referral: {},
    };

    if (referralId)
      userData.referral = {
        connect: {
          id: payload.referralId,
        },
      };

    return this.prisma.user.create({
      data: userData,
    });
  }

  async update(id: string, payload: UpdateUserDto) {
    const { roleId, referralId, ...data } = payload;

    return this.prisma.user.update({
      where: { id },
      data: {
        ...data,
        role: {
          connect: {
            id: payload.roleId,
          },
        },
        referral: {
          connect: {
            id: payload.referralId,
          },
        },
        password: payload.password
          ? this.hashService.createHash(payload.password)
          : undefined,
      },
    });
  }

  async updateRefreshToken(id: string, token: string | null) {
    const refreshToken = token ? this.hashService.createHash(token) : null;

    return this.prisma.user.update({
      where: { id },
      data: { refreshToken },
    });
  }

  async remove(id: string) {
    return this.prisma.user.delete({
      where: { id },
    });
  }
}
