import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import { Delivery, DeliveryPaymentStates, User } from '@prisma/client';
import { CreateDeliveryDto } from 'src/deliveries/dtos/create-delivery.dto';

import { DeliveriesRepository } from 'src/deliveries/deliveries.repository';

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
      delivery = await this.deliveriesRepository.create({
        amount: payload.amount,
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
        amount: delivery.amount,
        amountGs: delivery.amount * sale.exchange,
        label: delivery.description,
      };
    });

    const packages = sale.packages.map((pkg) => {
      return {
        id: pkg.id,
        type: 'PACKAGE',
        amount: pkg.amount,
        amountGs: pkg.amount * sale.exchange,
        label: pkg.description,
      };
    });

    const extraItems = sale.extraItems.map((item) => {
      return {
        id: item.id,
        type: 'EXTRA_ITEM',
        amount: item.amount,
        amountGs: item.amount * sale.exchange,
        label: item.description,
      };
    });

    return [...deliveries, ...packages, ...extraItems];
  }
}
