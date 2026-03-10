import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import { SalesRollbackService } from './sales.rollback.service';
import {
  City,
  Delivery,
  DeliveryPaymentStates,
  Invoice,
  Sale,
  SaleDelivery,
  SaleExtraItem,
  SalePackage,
  SalePayment,
  User,
  UserAddress
} from '@prisma/client';

import { DeliveriesRepository } from 'src/deliveries/deliveries.repository';
import { SettingsService } from 'src/settings/settings.service';
import { PackagesService } from 'src/packages/packages.service';
import { SalesListDto } from './dto/sales-list.dto';
import { DetailedSale } from './types/detailed-sale';
import { Permissions } from 'src/auth/types/permissions.enum';
import { AuthService } from 'src/auth/services/auth.service';
import { BackofficeNotificationsService } from '@common/services/backofficeNotifications.service';
import { calculateSaleTotals } from './utils/calculate-sale-totals';
import { isSalePaymentTotalValid } from './utils/is-sale-payment-total-valid';

@Injectable()
export class SalesService {
  constructor(
    private settingsService: SettingsService,
    private deliveriesRepository: DeliveriesRepository,
    private packagesService: PackagesService,
    private salesRepository: SalesRepository,
    private salesRollbackService: SalesRollbackService,
    private authService: AuthService,
    private backofficeNotificationsService: BackofficeNotificationsService,
  ) { }

  async findAll(params: SalesListDto) {
    const result = await this.salesRepository.findAll(params);
    const sales = result.data as DetailedSale[];

    result.data = sales.map((sale) => {
      const { deliveries, packages, extraItems, ...rest } = sale;
      const totals = calculateSaleTotals({
        saleExchange: sale.exchange,
        packages: packages.map((item) => ({
          amount: item.amount,
          exchange: item.exchange,
        })),
        deliveries: deliveries.map((item) => ({
          amount: item.amount,
        })),
        extraItems: extraItems.map((item) => ({
          amount: item.amount,
        })),
      });

      return { ...rest, totalGs: totals.totalWithDiscountGs };
    });

    return result;
  }

  async findOne(id: string) {
    const sale = await this.salesRepository.findOne(id);

    const items = this.getItems(sale);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

    const totals = calculateSaleTotals({
      saleExchange: sale.exchange,
      packages: sale.packages.map((item) => ({
        amount: item.amount,
        exchange: item.exchange,
      })),
      deliveries: sale.deliveries.map((item) => ({
        amount: item.amount,
      })),
      extraItems: sale.extraItems.map((item) => ({
        amount: item.amount,
      })),
    });

    return { ...rest, items, invoices, ...totals };
  }

  async create(payload: CreateSaleDto, user: User) {
    const canCreateSale = await this.authService.userCan(
      user,
      Permissions.SALE_CREATE,
    );

    // For customers role, can only create sales for himself
    // Used at request-delivery page
    if (!canCreateSale && payload.userId !== user.id)
      throw new ForbiddenException('Does not have enough permissions');

    let delivery!: Delivery & {
      userAddress: UserAddress & {
        city: City
      }
    };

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
    const totals = calculateSaleTotals({
      saleExchange: exchange,
      packages: payload.packages.map((item) => ({
        amount: item.priceUsd,
        exchange: Number(item.metadata.exchange),
      })),
      deliveries: payload.delivery
        ? [{ amount: payload.delivery.amount / exchange }]
        : [],
      extraItems: payload.others.map((item) => ({
        amount: item.priceUsd,
      })),
    });

    if (
      !isSalePaymentTotalValid({
        currency: payload.currency,
        saleExchange: exchange,
        expectedTotalUsd: totals.totalWithDiscount,
        expectedTotalGs: totals.totalWithDiscountGs,
        payments: payload.paymentsDetail,
      })
    )
      throw new BadRequestException(
        'Payments amount are less than the sale amount',
      );

    if (payload.delivery) {
      const deliveryAmount = payload.delivery.amount / exchange;
      const deliveryCost = payload.delivery.cost / exchange;
      const itemsAmount = payload.amount - deliveryAmount;

      delivery = await this.deliveriesRepository.create(
        {
          cost: deliveryCost,
          deliveryAmount,
          trackingId: payload.delivery.trackingId || null,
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
        },
        payload.requestedByCustomer,
      );
    }

    const newSale = this.salesRepository.create(
      {
        ...payload,
        amount: totals.totalWithDiscount,
      },
      user,
      delivery,
    );

    if (payload.delivery && payload.requestedByCustomer) {
      this.backofficeNotificationsService.createNotification({
        message: "Delivery Solicitado",
        type: 'DELIVERY',
        detailsPath: `/deliveries?id=$"{delivery.id}`,
        detail: [
          { label: "Solicitado por", value: user.fullName },
          { label: "Ciudad", value: delivery.userAddress.city.name }
        ],

      })
    }

    return newSale
  }

  revertPackageToDeposit(packageId: string, user: User) {
    return this.salesRepository
      .findActiveSaleIdByPackageId(packageId)
      .then((saleId) =>
        this.salesRollbackService.revertPackageFromSale(packageId, saleId, user),
      );
  }

  verifyPayment(saleId: string) {
    return this.salesRepository.verifyPayment(saleId);
  }

  getPendingOrders() {
    return this.salesRepository.pendingOrders();
  }

  updatePayments(saleId: string, payload: SalePayment[]) {
    return this.salesRepository.updatePayments(saleId, payload)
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
        priceGs: pkg.amount * pkg.exchange,
        description: pkg.description,
        metadata: pkg,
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
