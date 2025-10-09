import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { PackageStates, Prisma, User } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';
import { SettingsService } from 'src/settings/settings.service';
import { PackageListDto } from './dto/package-list.dto';
import { paginate } from '@common/utils/pagination.util';
import { Permissions } from 'src/auth/types/permissions.enum';
import { PackageWithRelations } from './dto/package-payloads';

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
    const exchange = Number((await this.settingsService.getExchange()).value);

    return this.prisma.package.create({
      data: {
        ...data,
        exchange,
        lastStatusChange: new Date(),
      },
      include: { store: true },
    });
  }

  private async buildWhereInput(params: PackageListDto, user: User) {
    const canReadPackages = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: Permissions.PACKAGE_GET },
      },
    });

    const where: Prisma.PackageWhereInput = {};
    const { state, from, to, search, sold } = params;

    if (!canReadPackages) where.userId = user.id;
    if (state) where.status = state;
    else where.status = { not: 'DELIVERED' };

    if (sold) {
      const bool = sold === 'false' ? false : true;
      where.sold = bool;
    }

    if (search)
      where.OR = [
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

    if (from && to)
      where.lastStatusChange = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.lastStatusChange = { gte: startOfDay(from) };
    else if (to) where.lastStatusChange = { lte: endOfDay(to) };

    return where;
  }

  async findAll(params: PackageListDto, user: User) {
    const where = await this.buildWhereInput(params, user);

    return paginate({
      model: this.prisma.package,
      include: {
        store: true,
        statusChanges: {
          where: {
            toState: 'IN_DEPOSIT',
          },
          orderBy: { date: 'desc' },
          take: 1,
        },
        user: {
          include: {
            fees: {
              where: {
                valid: true,
                validFrom: { lte: new Date() },
                validTo: { gte: new Date() },
              },
              take: 1,
            },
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
        salePackages: {
          include: {
            sale: true,
          },
        },
        user: {
          include: {
            fees: {
              where: {
                valid: true,
                validFrom: { lte: endOfDay(new Date()) },
                validTo: { gte: startOfDay(new Date()) },
              },
              orderBy: {
                createdAt: 'desc',
              },
              take: 1,
            },
          },
        },
      },
    });
  }

  async summary(params: PackageListDto, user: User) {
    const where = await this.buildWhereInput(params, user);
    const normalFee = Number((await this.settingsService.getExtraFee()).value);
    const discountFee = Number(
      (await this.settingsService.getStandardFee()).value,
    );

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
        user: {
          select: {
            fees: {
              where: {
                valid: true,
                validFrom: { lte: new Date() },
                validTo: { gte: new Date() },
              },
              take: 1,
            },
          },
        },
      },
    });

    const total = packages.reduce(
      (acc, pkg) => {
        if (!pkg.user)
          return {
            totalNormal: acc.totalNormal + normalFee * pkg.weight,
            totalDiscount: acc.totalDiscount + discountFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + normalFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + discountFee * pkg.weight * pkg.exchange,
          };

        if (pkg.user.fees.length) {
          const fee = pkg.user.fees[0];
          return {
            totalNormal: acc.totalNormal + fee.extraFee * pkg.weight,
            totalDiscount: acc.totalDiscount + fee.normalFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + fee.extraFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + fee.normalFee * pkg.weight * pkg.exchange,
          };
        } else
          return {
            totalNormal: acc.totalNormal + normalFee * pkg.weight,
            totalDiscount: acc.totalDiscount + discountFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + normalFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + discountFee * pkg.weight * pkg.exchange,
          };
      },
      {
        totalNormal: 0,
        totalDiscount: 0,
        totalNormalGs: 0,
        totalDiscountGs: 0,
      },
    );

    return {
      totalUsd: total,
      totalKg: result._sum.weight || 0,
      count: result._count.id || 0,
    };
  }

  async userInDepositPackagesSummary(user: User) {
    const normalFee = Number((await this.settingsService.getExtraFee()).value);
    const discountFee = Number(
      (await this.settingsService.getStandardFee()).value,
    );

    const result = await this.prisma.package.aggregate({
      _sum: { weight: true },
      _count: { id: true },
      where: { userId: user.id, status: 'IN_DEPOSIT' },
    });

    const packages = await this.prisma.package.findMany({
      where: { userId: user.id, status: 'IN_DEPOSIT' },
      select: {
        weight: true,
        exchange: true,
        user: {
          select: {
            fees: {
              where: {
                valid: true,
                validFrom: { lte: new Date() },
                validTo: { gte: new Date() },
              },
              take: 1,
            },
          },
        },
      },
    });

    const total = packages.reduce(
      (acc, pkg) => {
        if (!pkg.user)
          return {
            totalNormal: acc.totalNormal + normalFee * pkg.weight,
            totalDiscount: acc.totalDiscount + discountFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + normalFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + discountFee * pkg.weight * pkg.exchange,
          };

        if (pkg.user.fees.length) {
          const fee = pkg.user.fees[0];
          return {
            totalNormal: acc.totalNormal + fee.extraFee * pkg.weight,
            totalDiscount: acc.totalDiscount + fee.normalFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + fee.extraFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + fee.normalFee * pkg.weight * pkg.exchange,
          };
        } else
          return {
            totalNormal: acc.totalNormal + normalFee * pkg.weight,
            totalDiscount: acc.totalDiscount + discountFee * pkg.weight,
            totalNormalGs:
              acc.totalNormalGs + normalFee * pkg.weight * pkg.exchange,
            totalDiscountGs:
              acc.totalDiscountGs + discountFee * pkg.weight * pkg.exchange,
          };
      },
      {
        totalNormal: 0,
        totalDiscount: 0,
        totalNormalGs: 0,
        totalDiscountGs: 0,
      },
    );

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

  async findOne(id: string) {
    const _package = await this.prisma.package.findFirst({
      where: { id },
      include: {
        store: true,
        user: true,
      },
    });
    if (!_package) throw new NotFoundException(`Package not found`);
    return _package;
  }

  async update(id: string, data: UpdatePackageDto, user: User) {
    if (data.weight <= 0)
      throw new BadRequestException('Weight must be greater than 0');
    if (!data.userId) throw new BadRequestException('User ID is required');
    const pkg = await this.findOne(id);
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
      const pkg = await this.findOne(id);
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

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.package.delete({ where: { id } });
  }

  async linkToInvoice(ids: string[], invoiceId: string) {
    return this.prisma.package.updateMany({
      where: { id: { in: ids } },
      data: { invoiceId },
    });
  }
}
