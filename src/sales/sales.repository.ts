import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { PrismaService } from '@db/prisma/prisma.service';

import { SettingsService } from 'src/settings/settings.service';
import { ReferralCommissionState, SaleTerms, User } from '@prisma/client';

@Injectable()
export class SalesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  async create(data: CreateSaleDto, loggedUser: User) {
    const commissionPerKg = 1; // TODO: customize comission by referral
    const exchange = await this.settingsService.getExchange();
    const totalKg = data.packages.reduce((acc, item) => acc + item.weight, 0);

    const row = {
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
              amount: Number(item.amount),
              currency: data.currency,
              verified: true,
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
      salePackages: {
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

    const sale = await this.prisma.sale.create({
      data: row,
    });

    if (data.paid) {
      const packagesIds = data.packages.map((item) => item.id);
      await this.prisma.package.updateMany({
        where: { id: { in: packagesIds } },
        data: { paid: true },
      });
      console.log('paid packages', packagesIds);
    }

    return sale;
  }
}
