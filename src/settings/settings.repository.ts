import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

import { Setting, User } from '@prisma/client';

@Injectable()
export class SettingsRepository {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.globalSetting.findMany({
      where: {
        key: {
          notIn: ['MIN_WEIGHT', 'DEFAULT_ROLE'],
        },
      },
    });
  }

  async getChanges() {
    return this.prisma.globalSettingChanges.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            code: true,
          },
        },
      },
      orderBy: {
        changedAt: 'desc',
      },
    });
  }

  async getSetting(key: Setting) {
    return this.prisma.globalSetting.findFirst({
      where: { key },
    });
  }

  async updateExchange(key: Setting, value: string, user: User) {
    const currentValue = await this.getSetting(key);

    const exchange = await this.prisma.globalSetting.update({
      where: { key },
      data: {
        value,
        changes: {
          create: {
            oldValue: currentValue?.value || '',
            newValue: value,
            changedBy: user.id,
          },
        },
      },
    });

    await this.prisma.package.updateMany({
      where: { status: { in: ['IN_PROVIDER', 'IN_TRANSIT', 'PROCESSING'] } },
      data: { exchange: +value },
    });

    return exchange;
  }

  async getHolidays() {
    return this.prisma.holiday.findMany({
      orderBy: {
        date: 'asc',
      },
    });
  }
}
