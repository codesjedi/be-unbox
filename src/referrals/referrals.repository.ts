import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateReferralDto } from './dto/create-referral.dto';
import { UpdateReferralDto } from './dto/update-referral.dto';

import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class ReferralsRepository {
  constructor(private prisma: PrismaService) {}

  create(payload: CreateReferralDto) {
    return this.prisma.referral.create({
      data: payload,
    });
  }

  findAll() {
    return this.prisma.referral.findMany();
  }

  async findOne(id: string) {
    const referral = await this.prisma.referral.findUnique({
      where: { id },
    });

    if (!referral) throw new NotFoundException(`Referral not found`);
    return referral;
  }

  async update(id: string, payload: UpdateReferralDto) {
    await this.findOne(id);

    return this.prisma.referral.update({
      where: { id },
      data: payload,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.referral.delete({
      where: { id },
    });
  }
}
