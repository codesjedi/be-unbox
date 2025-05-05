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
    console.log({
      gte: startOfDay(from || new Date()),
      lte: endOfDay(to || new Date()),
    });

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
