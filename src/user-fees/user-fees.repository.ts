import { Injectable } from '@nestjs/common';
import { CreateUserFeeDto } from './dto/create-user-fee.dto';
import { UpdateUserFeeDto } from './dto/update-user-fee.dto';

import { PrismaService } from '@db/prisma/prisma.service';
import { FeeType, User } from '@prisma/client';

@Injectable()
export class UserFeesRepository {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.userFee.findMany();
  }

  async findOne(id: string) {
    return this.prisma.userFee.findUnique({
      where: { id },
    });
  }

  async create(payload: CreateUserFeeDto, creator: User) {
    const { userId, ...data } = payload;

    const fee = await this.prisma.userFee.create({
      data: {
        ...data,
        user: {
          connect: {
            id: userId,
          },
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
    return this.prisma.userFee.delete({
      where: { id },
    });
  }
}
