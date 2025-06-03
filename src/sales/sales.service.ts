import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import { Delivery, DeliveryPaymentStates, User } from '@prisma/client';
import { CreateDeliveryDto } from 'src/deliveries/dtos/create-delivery.dto';

import { DeliveriesRepository } from 'src/deliveries/deliveries.repository';
import { SettingsService } from 'src/settings/settings.service';

type SaleItem = {
  id: string;
  type: 'DELIVERY' | 'PACKAGE' | 'EXTRA_ITEM';
  amount: number;
  amountGs: number;
  label: string;
};

@Injectable()
export class SalesService {
  constructor(
    private settingsService: SettingsService,
    private deliveriesRepository: DeliveriesRepository,
    private salesRepository: SalesRepository,
  ) {}

  findAll() {
    return this.salesRepository.findAll();
  }

  async findOne(id: string) {
    const sale = await this.salesRepository.findOne(id);
    const items = this.getItems(sale);

    const { deliveries, packages, extraItems, ...rest } = sale;

    return { ...rest, items };
  }

  async create(payload: CreateSaleDto, user: User) {
    let delivery!: Delivery;

    if (payload.delivery) {
      const exchange = Number((await this.settingsService.getExchange()).value);

      delivery = await this.deliveriesRepository.create({
        amount: payload.delivery.amount / exchange,
        description: payload.delivery.description,
        providerId: payload.delivery.providerId,
        userAddressId: payload.delivery.userAddressId,

        scheduleDate: payload.delivery.scheduleDate,
        scheduleStartTime: payload.delivery.scheduleStartTime,
        scheduleEndTime: payload.delivery.scheduleEndTime,

        userPayment: payload.paid
          ? DeliveryPaymentStates.PAID
          : DeliveryPaymentStates.PENDING,
        deliveryPayment: DeliveryPaymentStates.PENDING,
        packages: payload.packages.map((item) => item.id),
      });
    }

    return this.salesRepository.create(payload, user, delivery);
  }

  // Utils

  private getItems(sale: any) {
    const deliveries = sale.deliveries.map((delivery) => {
      return {
        id: delivery.id,
        type: 'DELIVERY',
        priceUsd: delivery.amount,
        priceGs: delivery.amount * sale.exchange,
        description: delivery.description,
      };
    });

    const packages = sale.packages.map((pkg) => {
      return {
        id: pkg.id,
        type: 'PACKAGE',
        priceUsd: pkg.amount,
        priceGs: pkg.amount * sale.exchange,
        description: pkg.description,
      };
    });

    const extraItems = sale.extraItems.map((item) => {
      return {
        id: item.id,
        type: 'EXTRA_ITEM',
        priceUsd: item.amount,
        priceGs: item.amount * sale.exchange,
        description: item.description,
      };
    });

    return [...packages, ...deliveries, ...extraItems];
  }
}
