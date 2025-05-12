import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { CreateUserBillingDto } from './dto/create-user-billing.dto';
import { UpdateUserBillingDto } from './dto/update-user-billing.dto';

@Injectable()
export class UserBillingRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateUserBillingDto) {
    return this.prisma.userBillingData.create({
      data,
    });
  }

  findAll(userId?: string) {
    return this.prisma.userBillingData.findMany(
      userId ? { where: { userId } } : undefined,
    );
  }

  async findByUser(userId: string) {
    const data = await this.prisma.userBillingData.findMany({
      where: { userId },
    });

    return data;
  }

  async findOne(id: string) {
    const data = await this.prisma.userBillingData.findFirst({
      where: { id },
    });
    if (!data) throw new NotFoundException('Billing data not found');

    return data;
  }

  async update(id: string, data: UpdateUserBillingDto) {
    await this.findOne(id);

    return this.prisma.userBillingData.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.userBillingData.delete({
      where: { id },
    });
  }
}
