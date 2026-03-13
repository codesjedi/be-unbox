import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateReferralDto } from './dto/create-referral.dto';
import { ReferralListDto } from './dto/referral-list.dto';
import { ReferralUsersListDto } from './dto/referral-users-list.dto';
import { UpdateReferralDto } from './dto/update-referral.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { paginate } from '@common/utils/pagination.util';

@Injectable()
export class ReferralsRepository {
  constructor(private prisma: PrismaService) {}

  private baseInclude() {
    return {
      _count: {
        select: { users: true },
      },
    };
  }

  private mapReferral(referral: any) {
    const { _count, ...rest } = referral;
    return {
      ...rest,
      usersCount: _count?.users ?? 0,
    };
  }

  private getWhere(search?: string) {
    if (!search) return undefined;

    return {
      OR: [{ name: { contains: search, mode: 'insensitive' } }],
    };
  }

  private getOrderBy(
    sortBy: ReferralListDto['sortBy'] = 'name',
    sortOrder: ReferralListDto['sortOrder'] = 'asc',
  ) {
    switch (sortBy) {
      case 'commissionPerKg':
        return [{ commissionPerKg: sortOrder }];
      case 'usersCount':
        return [{ users: { _count: sortOrder } }];
      case 'createdAt':
        return [{ createdAt: sortOrder }];
      default:
        return [{ name: sortOrder }];
    }
  }

  async create(payload: CreateReferralDto) {
    const referral = await this.prisma.referral.create({
      data: {
        name: payload.name,
        commissionPerKg: payload.commissionPerKg,
      },
      include: this.baseInclude(),
    });

    return this.mapReferral(referral);
  }

  async findAll(params: ReferralListDto) {
    const data = await paginate({
      model: this.prisma.referral,
      page: params.page,
      limit: params.limit,
      where: this.getWhere(params.search),
      orderBy: this.getOrderBy(params.sortBy, params.sortOrder),
      include: this.baseInclude(),
    });

    return {
      ...data,
      data: data.data.map((referral) => this.mapReferral(referral)),
    };
  }

  findPublicAll() {
    return this.prisma.referral.findMany({
      select: {
        id: true,
        name: true,
        commissionPerKg: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ name: 'asc' }],
    });
  }

  async findOne(id: string) {
    const referral = await this.prisma.referral.findUnique({
      where: { id },
      include: this.baseInclude(),
    });

    if (!referral) throw new NotFoundException(`Referral not found`);
    return this.mapReferral(referral);
  }

  async findUsers(id: string, params: ReferralUsersListDto) {
    await this.findOne(id);

    const where = {
      referralId: id,
      ...(params.search
        ? {
            OR: [
              { fullName: { contains: params.search, mode: 'insensitive' } },
              { code: { contains: params.search, mode: 'insensitive' } },
              { email: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return paginate({
      model: this.prisma.user,
      page: params.page,
      limit: params.limit,
      where,
      omit: {
        password: true,
        refreshToken: true,
        resetPasswordToken: true,
        resetPasswordExpires: true,
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async update(id: string, payload: UpdateReferralDto) {
    await this.findOne(id);

    const referral = await this.prisma.referral.update({
      where: { id },
      data: {
        ...(payload.name !== undefined ? { name: payload.name } : {}),
        ...(payload.commissionPerKg !== undefined
          ? { commissionPerKg: payload.commissionPerKg }
          : {}),
      },
      include: this.baseInclude(),
    });

    return this.mapReferral(referral);
  }

  async remove(id: string) {
    await this.findOne(id);

    const [usersCount, salesCount, liquidationsCount] = await Promise.all([
      this.prisma.user.count({ where: { referralId: id } }),
      this.prisma.sale.count({ where: { commissionReferralId: id } }),
      this.prisma.commissionLiquidation.count({
        where: { commissionReferralId: id },
      }),
    ]);

    if (usersCount > 0) {
      throw new BadRequestException(
        'No se puede eliminar el referido porque tiene usuarios asociados.',
      );
    }

    if (salesCount > 0 || liquidationsCount > 0) {
      throw new BadRequestException(
        'No se puede eliminar el referido porque tiene historial de comisiones o liquidaciones.',
      );
    }

    return this.prisma.referral.delete({
      where: { id },
    });
  }
}
