import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { DeliveryPaymentStates, DeliveryStates } from '@prisma/client';
import { CreateDeliveryDto } from './dtos/create-delivery.dto';
import { SettingsService } from 'src/settings/settings.service';
import { addDays, isBefore } from 'date-fns';

@Injectable()
export class DeliveriesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  async findAll() {
    return this.prisma.delivery.findMany({
      include: {
        provider: true,
        packages: {
          select: {
            package: true,
          },
        },
        saleDeliveries: {
          select: {
            saleId: true,
            sale: {
              select: {
                paid: true,
                payments: true,
              },
            },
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

  async findMany(ids: string[]) {
    return this.prisma.delivery.findMany({
      where: { id: { in: ids } },
    });
  }

  async findOne(id: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');
    return delivery;
  }

  async create(data: CreateDeliveryDto) {
    const { packages, ...rest } = data;
    const exchange = Number((await this.settingsService.getExchange()).value);

    if (isBefore(data.scheduleDate, addDays(new Date(), 1)))
      throw new BadRequestException(
        'Schedule date must be at least 24hs after current date',
      );

    return this.prisma.delivery.create({
      data: {
        ...rest,
        description: data.description,
        exchange,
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

  getProviders() {
    return this.prisma.deliveryProvider.findMany();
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

  async linkToInvoice(ids: string[], invoiceId: string) {
    return this.prisma.delivery.updateMany({
      where: { id: { in: ids } },
      data: { invoiceId },
    });
  }

  async markAsPaid(id: string) {
    await this.findOne(id);
    return this.prisma.delivery.update({
      where: { id },
      data: {
        userPayment: DeliveryPaymentStates.PAID,
      },
    });
  }
}
