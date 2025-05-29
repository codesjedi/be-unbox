import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { PackageStates } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';

@Injectable()
export class PackagesRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreatePackageDto) {
    return this.prisma.package.create({
      data: {
        ...data,
        status: PackageStates.IN_DEPOSIT,
      },
      include: {
        store: true,
      },
    });
  }

  findAll(from?: Date, to?: Date, state?: PackageStates) {
    return this.prisma.package.findMany({
      include: {
        store: true,
        user: true,
      },
      where: {
        createdAt: {
          gte: startOfDay(from || new Date()),
          lte: endOfDay(to || new Date()),
        },
        status: state,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async summary(from?: Date, to?: Date, state?: PackageStates) {
    const where = {
      createdAt: {
        gte: startOfDay(from || new Date()),
        lte: endOfDay(to || new Date()),
      },
      ...(state ? { status: state } : {}),
    };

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
    await this.findOne(id);
    return this.prisma.package.update({
      where: { id },
      data,
      include: {
        store: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.package.delete({ where: { id } });
  }
}
