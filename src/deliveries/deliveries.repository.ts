import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { DeliveryStates } from '@prisma/client';
import { CreateDeliveryDto } from './dtos/create-delivery.dto';

@Injectable()
export class DeliveriesRepository {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.delivery.findMany({
      include: {
        provider: true,
        packages: {
          select: {
            package: true,
          },
        },
        userAddress: {
          select: {
            id: true,
            address: true,
            phone: true,
            hint: true,
            city: true,
            user: true,
          },
        },
      },
    });
  }

  async create(data: CreateDeliveryDto) {
    const { packages, ...rest } = data;

    return this.prisma.delivery.create({
      data: {
        ...rest,
        description: data.description,
        packages: {
          createMany: {
            data: packages.map((item) => {
              return {
                packageId: item,
              };
            }),
          },
        },
        status: DeliveryStates.REQUESTED,
      },
    });
  }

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
