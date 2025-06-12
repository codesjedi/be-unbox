import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import {
  Delivery,
  DeliveryPaymentStates,
  Invoice,
  Prisma,
  Sale,
  SaleDelivery,
  SaleExtraItem,
  SalePackage,
  User,
} from '@prisma/client';
import { CreateDeliveryDto } from 'src/deliveries/dtos/create-delivery.dto';

import { DeliveriesRepository } from 'src/deliveries/deliveries.repository';
import { SettingsService } from 'src/settings/settings.service';
import { PackagesService } from 'src/packages/packages.service';
import { SalesListDto } from './dto/sales-list.dto';
import { addDays, isBefore } from 'date-fns';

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
    private packagesService: PackagesService,
    private salesRepository: SalesRepository,
  ) {}

  findAll(params: SalesListDto) {
    return this.salesRepository.findAll(params);
  }

  async findOne(id: string) {
    const sale = await this.salesRepository.findOne(id);

    const items = this.getItems(sale);
    const { deliveries, packages, extraItems, ...rest } = sale;

    const invoices: {
      id: string;
      document: string;
      companyName: string;
    }[] = [];
    function formatInvoice(invoice?: Invoice) {
      if (!invoice) return;
      const { id, document, companyName } = invoice;
      if (invoices.some((inv) => inv.id === id)) return;
      invoices.push({ id, document, companyName });
    }

    sale.packages.forEach(({ package: pkg }) => formatInvoice(pkg.invoice));
    sale.deliveries.forEach(({ delivery }) => formatInvoice(delivery.invoice));
    sale.extraItems.forEach(({ invoice }) => formatInvoice(invoice));

    return { ...rest, items, invoices };
  }

  async create(payload: CreateSaleDto, user: User) {
    let delivery!: Delivery;

    if (!payload.paymentsDetail.length)
      throw new BadRequestException('PaymentsDetail is empty');

    if (!payload.userId) throw new BadRequestException('UserId is required');

    if (!payload.packages.length)
      throw new BadRequestException('Packages is empty');

    const availableForSale = await this.packagesService.availableForSale(
      payload.packages.map((pkg) => pkg.id),
    );
    if (!availableForSale)
      throw new BadRequestException('Some packages are not available for sale');

    const exchange = Number((await this.settingsService.getExchange()).value);
    const paymentsTotal = payload.paymentsDetail.reduce((acc, payment) => {
      if (payload.currency === 'USD')
        return (acc += parseFloat(payment.amount));
      if (payload.currency === 'PYG')
        return (acc += Number(payment.amount) / exchange);
    }, 0);

    if (paymentsTotal < payload.amount)
      throw new BadRequestException(
        'Payments amount are less than the sale amount',
      );

    if (payload.delivery) {
      if (isBefore(payload.delivery.scheduleDate, addDays(new Date(), 1)))
        throw new BadRequestException(
          'Schedule date must be at least 24hs after current date',
        );

      const deliveryAmount = payload.delivery.amount / exchange;
      const deliveryCost = payload.delivery.cost / exchange;
      const itemsAmount = payload.amount - deliveryAmount;

      delivery = await this.deliveriesRepository.create({
        cost: deliveryCost,
        deliveryAmount,
        itemsAmount,
        totalAmount: itemsAmount + deliveryAmount,
        description: payload.delivery.description,
        providerId: payload.delivery.providerId,
        userAddressId: payload.delivery.userAddressId,

        scheduleDate: payload.delivery.scheduleDate,
        scheduleStartTime: payload.delivery.scheduleStartTime,
        scheduleEndTime: payload.delivery.scheduleEndTime,

        userPayment: DeliveryPaymentStates.PENDING,
        deliveryPayment: DeliveryPaymentStates.PENDING,
        packages: payload.packages.map((item) => item.id),
        paymentVerified: false,
      });
    }

    return this.salesRepository.create(payload, user, delivery);
  }

  verifyPayment(saleId: string) {
    return this.salesRepository.verifyPayment(saleId);
  }

  // Utils

  private getItems(
    sale: Sale & {
      deliveries: SaleDelivery[];
      packages: SalePackage[];
      extraItems: SaleExtraItem[];
    },
  ) {
    const deliveries = sale.deliveries.map((delivery) => {
      return {
        id: delivery.deliveryId,
        type: 'DELIVERY',
        priceUsd: delivery.amount,
        priceGs: delivery.amount * sale.exchange,
        description: delivery.description,
      };
    });

    const packages = sale.packages.map((pkg) => {
      return {
        id: pkg.packageId,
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
