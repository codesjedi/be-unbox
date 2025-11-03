import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { User } from '@prisma/client';

@Injectable({})
export class UserCityService {
  private logger = new Logger('UserCityService');
  constructor(private prisma: PrismaService) {}

  async updateUserCity(user: User, cityId: string) {
    this.logger.log(`Updating user (${user.code}) cityId: ${cityId}`);

    return this.prisma.user.update({
      where: { id: user.id },
      data: { cityId },
    });
  }
}
