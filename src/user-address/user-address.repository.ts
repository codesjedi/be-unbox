import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserAddressDto } from './dto/create-user-address.dto';
import { UpdateUserAddressDto } from './dto/update-user-address.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class UserAddressRepository {
  private selectFields = {
    zone: {
      select: { id: true, name: true },
    },
    city: {
      select: { id: true, name: true },
    },
    neighborhood: {
      select: { id: true, name: true },
    },
  };

  constructor(private prisma: PrismaService) { }

  create(data: CreateUserAddressDto) {
    const { neighborhoodId, hint, ...rest } = data;

    return this.prisma.userAddress.create({
      data: {
        ...rest,
        ...(hint ? { hint } : undefined),
        ...(neighborhoodId ? { neighborhoodId } : undefined),
      },
    });
  }

  findAll(userId?: string) {
    const options: Prisma.UserAddressFindManyArgs = {
      where: { active: true },
      include: { ...this.selectFields },
    };

    if (userId) options.where = { ...options.where, userId };

    return this.prisma.userAddress.findMany(options);
  }

  findByUser(id: string) {
    return this.prisma.userAddress.findMany({
      where: { userId: id, active: true },
      include: this.selectFields,
    });
  }

  async findOne(id: string) {
    const address = await this.prisma.userAddress.findUnique({
      where: { id },
      include: this.selectFields,
    });
    if (!address) throw new NotFoundException(`Address not found`);

    return address;
  }

  async update(id: string, data: UpdateUserAddressDto) {
    await this.findOne(id);
    return this.prisma.userAddress.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.userAddress.update({
      where: { id },
      data: { active: false },
    });
  }
}
