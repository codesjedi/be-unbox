import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { SettingsService } from 'src/settings/settings.service';

import { CreateSaleDto, SalePayment } from './dto/create-sale.dto';
import {
  Delivery,
  DeliveryPaymentStates,
  PaymentMethod,
  Prisma,
  ReferralCommissionState,
  SaleTerms,
  User,
} from '@prisma/client';

@Injectable()
export class SalesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  private isPaymentVerified(payment: SalePayment) {
    return payment.method === PaymentMethod.CASH;
  }

  async create(data: CreateSaleDto, loggedUser: User, delivery?: Delivery) {
    const commissionPerKg = 1; // TODO: customize comission by referral
    const exchange = await this.settingsService.getExchange();
    const totalKg = data.packages.reduce((acc, item) => acc + item.weight, 0);

    const row: Prisma.SaleCreateInput = {
      amount: data.amount,
      exchange: Number(exchange.value),
      paid: data.paid,
      paidAt: data.paid ? new Date() : null,
      saleTerms: data.paid ? SaleTerms.CASH : SaleTerms.CREDIT,
      weight: totalKg,
      referralCommission: commissionPerKg * totalKg,
      commissionState: ReferralCommissionState.PENDING,
      createdByUser: {
        connect: {
          id: loggedUser.id,
        },
      },
      user: {
        connect: {
          id: data.userId,
        },
      },
      payments: {
        createMany: {
          data: data.paymentsDetail.map((item) => {
            return {
              method: item.method,
              amount: Number(item.amount),
              currency: data.currency,
              verified: delivery ? false : this.isPaymentVerified(item),
            };
          }),
        },
      },
      extraItems: {
        createMany: {
          data: data.others.map((item) => {
            return {
              amount: item.priceUsd,
              description: item.description,
            };
          }),
        },
      },
      packages: {
        createMany: {
          data: data.packages.map((item) => {
            return {
              fee: item.fee,
              amount: item.priceUsd,
              exchange: Number(exchange.value),
              description: item.description,
              packageId: item.id,
            };
          }),
        },
      },
    };

    if (delivery)
      row.deliveries = {
        create: {
          deliveryId: delivery.id,
          description: delivery.description,
          chargedToUser: true,
          amount: delivery.deliveryAmount,
        },
      };

    const sale = await this.prisma.sale.create({
      data: row,
    });

    if (data.paid || delivery) {
      const packagesIds = data.packages.map((item) => item.id);
      await this.prisma.package.updateMany({
        where: { id: { in: packagesIds } },
        data: {
          paid: data.paid,
          delivery: !!delivery,
        },
      });
    }

    return sale;
  }

  async findOne(id: string) {
    const sale = this.prisma.sale.findFirst({
      where: { id },
      include: {
        user: true,
        packages: true,
        deliveries: true,
        extraItems: true,
        createdByUser: true,
        payments: true,
      },
    });

    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  async verifyPayment(id: string) {
    const sale = await this.findOne(id);

    await this.prisma.salePayment.updateMany({
      where: {
        saleId: id,
      },
      data: {
        verified: true,
      },
    });

    if (sale.deliveries.length) {
      await this.prisma.delivery.updateMany({
        where: {
          id: {
            in: sale.deliveries.map((delivery) => delivery.deliveryId),
          },
        },
        data: {
          paymentVerified: true,
          userPayment: DeliveryPaymentStates.PAID,
        },
      });
    }
  }

  findAll() {
    return this.prisma.sale.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            code: true,
          },
        },
        payments: true,
      },
    });
  }
}
