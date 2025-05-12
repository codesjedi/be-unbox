import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

import { Setting } from '@prisma/client';

@Injectable()
export class SettingsRepository {
  constructor(private prisma: PrismaService) {}

  async getExchange() {
    return this.prisma.globalSetting.findFirst({
      where: { key: Setting.EXCHANGE },
    });
  }
}
