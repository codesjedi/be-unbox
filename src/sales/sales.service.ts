import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import { Delivery, DeliveryPaymentStates, User } from '@prisma/client';
import { CreateDeliveryDto } from 'src/deliveries/dtos/create-delivery.dto';

import { DeliveriesRepository } from 'src/deliveries/deliveries.repository';

@Injectable()
export class SalesService {
  constructor(
    private deliveriesRepository: DeliveriesRepository,
    private salesRepository: SalesRepository,
  ) {}

  findAll() {
    return this.salesRepository.findAll();
  }

  async create(payload: CreateSaleDto, user: User) {
    let delivery!: Delivery;

    if (payload.delivery) {
      delivery = await this.deliveriesRepository.create({
        amount: payload.amount,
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
}
