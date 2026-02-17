import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { PackageStates, Prisma, Provider, User, UserFee } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';
import { SettingsService } from 'src/settings/settings.service';
import { PackageListDto } from './dto/package-list.dto';
import { paginate } from '@common/utils/pagination.util';
import { Permissions } from 'src/auth/types/permissions.enum';
import { PackageWithRelations } from './dto/package-payloads';
import { includeUserFeesConfig } from '@common/utils/include-fees-config';

type PackageForPriceCalc = {
  weight: number;
  exchange: number;
  provider: Provider;
  user: {
    feeType: string;
    fees: UserFee[];
  } | null;
};

type PriceSummary = {
  totalNormal: number;
  totalDiscount: number;
  totalNormalGs: number;
  totalDiscountGs: number;
};

@Injectable()
export class PackagesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) { }

  async create(data: CreatePackageDto) {
    if (data.weight <= 0)
      throw new BadRequestException('Weight must be greater than 0');
    if (!data.userId) throw new BadRequestException('User ID is required');

    const user = await this.prisma.user.findUnique({
      where: { id: data.userId },
      select: { active: true },
    });
    if (!user) throw new BadRequestException('User not found');
    if (!user.active)
      throw new BadRequestException('Cannot assign package to disabled user');

    const exchange = Number((await this.settingsService.getExchange()).value);

    try {
      return await this.prisma.package.create({
        data: {
          ...data,
          exchange,
          lastStatusChange: new Date(),
        },
        include: { store: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Ya existe un paquete con el tracking ID: ${data.trackingId}`,
        );
      }
      throw error;
    }
  }

  private async buildWhereInput(params: PackageListDto, user: User) {
    const canReadPackages = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: Permissions.PACKAGE_GET },
      },
    });

    const where: Prisma.PackageWhereInput = {
      deleted: false,
      AND: [],
    };
    const { provider, state, from, to, search, sold, groupId, userId, includeDelivered } = params;

    const andConditions: Prisma.PackageWhereInput[] = [];

    // 1. Security Filter
    if (!canReadPackages) {
      andConditions.push({ userId: user.id });
    }

    // 2. Group Filter
    if (groupId) {
      const groupUsers = await this.prisma.user.findMany({
        where: { groupId },
        select: { id: true },
      });
      const groupUserIds = groupUsers.map((u) => u.id);

      if (groupUserIds.length > 0) {
        andConditions.push({ userId: { in: groupUserIds } });
      } else {
        andConditions.push({ userId: { in: [] } });
      }
    }

    if (userId) {
      andConditions.push({ userId });
    }

    // 3. Other Filters
    if (state) where.status = state;
    else if (includeDelivered !== 'true') where.status = { not: 'DELIVERED' };

    if (provider) where.providerId = provider;

    if (sold) {
      const bool = sold === 'false' ? false : true;
      where.sold = bool;
    }

    // 4. Search Filter
    if (search) {
      const searchConditions: Prisma.PackageWhereInput[] = [
        { trackingId: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { document: { startsWith: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
      where.OR = searchConditions;
    }

    // 5. Date Range Filter
    if (from && to)
      where.lastStatusChange = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.lastStatusChange = { gte: startOfDay(from) };
    else if (to) where.lastStatusChange = { lte: endOfDay(to) };

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    return where;
  }

  async findAll(params: PackageListDto, user: User) {
    const where = await this.buildWhereInput(params, user);

    return paginate({
      model: this.prisma.package,
      include: {
        store: true,
        additionalCosts: {
          where: {
            deleted: false,
          },
        },
        provider: true,
        statusChanges: {
          where: {
            toState: 'IN_DEPOSIT',
          },
          orderBy: { date: 'desc' },
          take: 1,
        },
        user: {
          include: {
            fees: includeUserFeesConfig,
            userAddresses: {
              select: {
                address: true,
                city: true,
              },
            },
          },
        },
      },
      page: params.page,
      limit: params.limit,
      where,
      orderBy: { lastStatusChange: 'desc' },
    });
  }

  async findMany(ids: string[]): Promise<PackageWithRelations[]> {
    return this.prisma.package.findMany({
      where: { id: { in: ids } },
      include: {
        provider: true,
        salePackages: {
          include: {
            sale: true,
          },
        },
        user: {
          include: {
            fees: includeUserFeesConfig,
          },
        },
      },
    });
  }

  private calculatePriceSummary(packages: PackageForPriceCalc[]): PriceSummary {
    return packages.reduce(
      (acc, pkg) => {
        const provider = pkg.provider;

        let relatedFees: UserFee[] = [];
        if (pkg.user)
          relatedFees = pkg.user.fees.filter(
            (fee) => fee.providerId === provider.id,
          );

        if (
          !pkg.user ||
          !relatedFees.length ||
          pkg.user.feeType === 'STANDARD'
        ) {
          const normal = acc.totalNormal + provider.extraFee * pkg.weight;
          const discount = acc.totalDiscount + provider.normalFee * pkg.weight;
          const normalGs =
            acc.totalNormalGs + provider.extraFee * pkg.weight * pkg.exchange;
          const discountGs =
            acc.totalDiscountGs +
            provider.normalFee * pkg.weight * pkg.exchange;

          return {
            totalNormal: normal,
            totalDiscount: discount,
            totalNormalGs: normalGs,
            totalDiscountGs: discountGs,
          };
        }

        const fee = relatedFees[0];
        return {
          totalNormal: acc.totalNormal + fee.extraFee * pkg.weight,
          totalDiscount: acc.totalDiscount + fee.normalFee * pkg.weight,
          totalNormalGs:
            acc.totalNormalGs + fee.extraFee * pkg.weight * pkg.exchange,
          totalDiscountGs:
            acc.totalDiscountGs + fee.normalFee * pkg.weight * pkg.exchange,
        };
      },
      {
        totalNormal: 0,
        totalDiscount: 0,
        totalNormalGs: 0,
        totalDiscountGs: 0,
      },
    );
  }

  async summary(params: PackageListDto, user: User) {
    const where = await this.buildWhereInput(params, user);

    const result = await this.prisma.package.aggregate({
      _sum: { weight: true },
      _count: { id: true },
      where,
    });

    const packages = await this.prisma.package.findMany({
      where,
      select: {
        weight: true,
        exchange: true,
        provider: true,
        user: {
          select: {
            feeType: true,
            fees: includeUserFeesConfig,
          },
        },
      },
    });

    const total = this.calculatePriceSummary(packages as PackageForPriceCalc[]);

    return {
      totalUsd: total,
      totalKg: result._sum.weight || 0,
      count: result._count.id || 0,
    };
  }

  async userInDepositPackagesSummary(user: User) {
    const where = { userId: user.id, status: PackageStates.IN_DEPOSIT, deleted: false };

    const result = await this.prisma.package.aggregate({
      _sum: { weight: true },
      _count: { id: true },
      where,
    });

    const packages = await this.prisma.package.findMany({
      where,
      select: {
        weight: true,
        exchange: true,
        provider: true,
        user: {
          select: {
            feeType: true,
            fees: includeUserFeesConfig,
          },
        },
      },
    });

    const total = this.calculatePriceSummary(packages as PackageForPriceCalc[]);

    return {
      totalUsd: total,
      totalKg: result._sum.weight || 0,
      count: result._count.id || 0,
    };
  }

  async userInDepositPackages(user: User) {
    return this.findAll(
      {
        state: PackageStates.IN_DEPOSIT,
        sold: 'false',
        limit: 1000,
        page: 1,
        search: user.code,
      },
      user,
    );
  }

  async findOne(id: string, user: User) {
    const canReadPackages = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: Permissions.PACKAGE_GET },
      },
    });

    const _package = await this.prisma.package.findFirst({
      where: {
        id,
        ...(canReadPackages ? {} : { userId: user.id })
      },
      include: {
        store: true,
        provider: true,
        additionalCosts: {
          where: {
            deleted: false,
          },
        },
        user: {
          include: {
            fees: includeUserFeesConfig,
          },
        },
      },
    });
    if (!_package) throw new NotFoundException(`Package not found`);
    return _package;
  }

  async update(id: string, data: UpdatePackageDto, user: User) {
    if (data.weight <= 0)
      throw new BadRequestException('Weight must be greater than 0');
    if (!data.userId) throw new BadRequestException('User ID is required');
    const pkg = await this.findOne(id, user);

    if (data.userId !== pkg.userId) {
      const targetUser = await this.prisma.user.findUnique({
        where: { id: data.userId },
        select: { active: true },
      });
      if (!targetUser) throw new BadRequestException('User not found');
      if (!targetUser.active)
        throw new BadRequestException('Cannot assign package to disabled user');
    }

    const exchange = Number((await this.settingsService.getExchange()).value);

    if (pkg.status != data.status) {
      await this.prisma.packageStatusChange.create({
        data: {
          fromState: pkg.status,
          toState: data.status,
          package: { connect: { id } },
          user: { connect: { id: user.id } },
        },
      });
    }

    return this.prisma.package.update({
      where: { id },
      data: {
        ...data,
        ...(pkg.status !== PackageStates.IN_DEPOSIT &&
          data.status === PackageStates.IN_DEPOSIT
          ? { exchange }
          : undefined),
        ...(pkg.status !== data.status
          ? { lastStatusChange: new Date() }
          : undefined),
      },
      include: { store: true },
    });
  }

  async changeState(packagesIds: string[], state: PackageStates, user: User) {
    const currentExchange = Number(
      (await this.settingsService.getExchange()).value,
    );

    for (const id of packagesIds) {
      const pkg = await this.findOne(id, user);
      await this.prisma.packageStatusChange.create({
        data: {
          fromState: pkg.status,
          toState: state,
          package: { connect: { id } },
          user: { connect: { id: user.id } },
        },
      });
    }

    const updated = await this.prisma.package.updateMany({
      where: { id: { in: packagesIds } },
      data: {
        status: state,
        lastStatusChange: new Date(),
        ...(state === PackageStates.IN_DEPOSIT
          ? { exchange: currentExchange }
          : undefined),
      },
    });

    return updated;
  }

  async remove(id: string, user: User) {
    const pkg = await this.findOne(id, user);
    if (pkg.sold) {
      throw new BadRequestException('Cannot delete sold package')
    }

    return this.prisma.package.update({
      where: { id },
      data: {
        deleted: true,
        deletedAt: new Date(),
        deletedBy: user.id
      }
    })
  }

  async linkToInvoice(ids: string[], invoiceId: string) {
    return this.prisma.package.updateMany({
      where: { id: { in: ids } },
      data: { invoiceId },
    });
  }
}
