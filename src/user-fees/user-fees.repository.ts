import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserFeeDto } from './dto/create-user-fee.dto';
import { UpdateUserFeeDto } from './dto/update-user-fee.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { FeeType, Prisma, User } from '@prisma/client';

@Injectable()
export class UserFeesRepository {
  constructor(private prisma: PrismaService) { }

  async findAll(userId?: string) {
    const where: Prisma.UserFeeWhereInput = {}

    if (userId)
      where.userId = userId;

    return this.prisma.userFee.findMany({
      where,
      include: {
        provider: true
      }
    });
  }

  async findOne(id: string) {
    const fee = await this.prisma.userFee.findUnique({
      where: { id },
    });

    if (!fee) throw new NotFoundException('Fee Not found')

    return fee
  }

  async create(payload: CreateUserFeeDto, creator: User) {
    const { userId, providerId, ...data } = payload;

    const fee = await this.prisma.userFee.create({
      data: {
        ...data,
        user: {
          connect: {
            id: userId,
          },
        },
        provider: {
          connect: {
            id: providerId
          }
        },
        creator: {
          connect: {
            id: creator.id,
          },
        },
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        feeType: FeeType.PREFERENTIAL,
      },
    });

    return fee;
  }

  async update(id: string, payload: UpdateUserFeeDto) {
    return this.prisma.userFee.update({
      where: { id },
      data: payload,
    });
  }

  async removeUserFees(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { feeType: 'STANDARD' },
    });

    return this.prisma.userFee.deleteMany({
      where: { userId },
    });
  }

  async remove(id: string) {
    const fee = await this.findOne(id)

    await this.prisma.userFee.delete({
      where: { id },
    });

    const remainingFees = await this.prisma.userFee.count({
      where: { userId: fee.userId }
    })

    if (!remainingFees) 
      await this.prisma.user.update({
        where: { id: fee.userId },
        data: { feeType: 'STANDARD' }
      })
  }
}
