import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class DeliveriesRepository {
  constructor(private prisma: PrismaService) {}

  async providerPriceByCity(providerId: string, cityId: string) {
    const price = await this.prisma.providerZonePrice.findFirst({
      where: {
        AND: [{ providerId }, { cityId }],
      },
    });

    if (!price) throw new NotFoundException('Price not found');

    return price;
  }
}
