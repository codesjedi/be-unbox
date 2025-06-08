import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { PackageStates, Prisma } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';
import { SettingsService } from 'src/settings/settings.service';
import { PackageListDto } from './dto/package-list.dto';
import { paginate } from '@common/utils/pagination.util';

@Injectable()
export class PackagesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  private async getPackageValues(data: CreatePackageDto | UpdatePackageDto) {
    const exchange = Number((await this.settingsService.getExchange()).value);
    const userFee = await this.prisma.userFee.findFirst({
      where: {
        userId: data.userId,
        valid: true,
        validFrom: { lte: new Date() },
        validTo: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    const globalFee = Number(
      (await this.settingsService.getStandardFee()).value,
    );
    const fee = userFee ? userFee.normalFee : globalFee;
    const amount = data.weight * fee;

    return { fee, exchange, amount };
  }

  async create(data: CreatePackageDto) {
    if (data.weight <= 0)
      throw new BadRequestException('Weight must be greater than 0');
    if (!data.userId) throw new BadRequestException('User ID is required');

    const { fee, exchange, amount } = await this.getPackageValues(data);

    return this.prisma.package.create({
      data: {
        ...data,
        amount,
        fee,
        exchange,
      },
      include: {
        store: true,
      },
    });
  }

  private buildWhereInput(params: PackageListDto) {
    const where: Prisma.PackageWhereInput = {};
    const { state, from, to, search, sold } = params;

    if (state) where.status = state;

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
              { name: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];

    if (from && to)
      where.createdAt = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.createdAt = { gte: startOfDay(from) };
    else if (to) where.createdAt = { lte: endOfDay(to) };

    return where;
  }

  findAll(params: PackageListDto) {
    const where = this.buildWhereInput(params);

    return paginate({
      model: this.prisma.package,
      include: {
        store: true,
        user: true,
      },
      page: params.page,
      limit: params.limit,
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findMany(ids: string[]) {
    return this.prisma.package.findMany({
      where: { id: { in: ids } },
      include: {
        salePackages: {
          include: {
            sale: true,
          },
        },
      },
    });
  }

  async summary(params: PackageListDto) {
    const where = this.buildWhereInput(params);

    const result = await this.prisma.package.aggregate({
      _sum: {
        amount: true,
        weight: true,
      },
      _count: {
        id: true,
      },
      where,
    });

    return {
      totalUsd: result._sum.amount || 0,
      totalKg: result._sum.weight || 0,
      count: result._count.id || 0,
    };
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

  async update(id: string, data: UpdatePackageDto) {
    if (data.weight <= 0)
      throw new BadRequestException('Weight must be greater than 0');

    if (!data.userId) throw new BadRequestException('User ID is required');

    await this.findOne(id);

    const { fee, exchange, amount } = await this.getPackageValues(data);

    return this.prisma.package.update({
      where: { id },
      data: {
        ...data,
        amount,
        fee,
        exchange,
      },
      include: {
        store: true,
      },
    });
  }

  async changeState(packagesIds: string[], state: PackageStates) {
    return await this.prisma.package.updateMany({
      where: { id: { in: packagesIds } },
      data: { status: state },
    });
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
