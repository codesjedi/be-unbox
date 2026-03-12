import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { SettingsService } from 'src/settings/settings.service';

import { CreateSaleDto } from './dto/create-sale.dto';
import {
  Delivery,
  DeliveryPaymentStates,
  PackageStates,
  PaymentMethod,
  Prisma,
  CommissionCurrency,
  ReferralCommissionState,
  SalePayment,
  SaleTerms,
  User,
} from '@prisma/client';
import { paginate } from '@common/utils/pagination.util';
import { normalizeCurrencyAmount } from '@common/utils/normalize-currency-amount.util';
import { SalesListDto } from './dto/sales-list.dto';
import { endOfDay, startOfDay } from 'date-fns';
import { CommissionsService } from 'src/commissions/commissions.service';
import { registerPackageStatusChanges } from 'src/packages/utils/package-status-history.util';

@Injectable()
export class SalesRepository {
  constructor(
    private settingsService: SettingsService,
    private commissionsService: CommissionsService,
    private prisma: PrismaService,
  ) {}

  async create(data: CreateSaleDto, loggedUser: User, delivery?: Delivery) {
    const exchange = await this.settingsService.getExchange();
    const totalKg = data.packages.reduce((acc, item) => acc + item.weight, 0);
    const customer = await this.prisma.user.findUnique({
      where: { id: data.userId },
      select: {
        referralId: true,
        referral: {
          select: {
            commissionPerKg: true,
          },
        },
      },
    });

    const createdAt = new Date();
    const defaultRate = customer?.referral?.commissionPerKg || 0;
    const resolvedRate = customer?.referralId
      ? await this.commissionsService.resolveCommissionRate(
          customer.referralId,
          createdAt,
        )
      : null;

    const commissionRatePerKg =
      resolvedRate?.ratePerKg != null ? resolvedRate.ratePerKg : defaultRate;
    const commissionState = customer?.referralId
      ? ReferralCommissionState.PENDING
      : ReferralCommissionState.NOT_APPLICABLE;
    const referralCommission = customer?.referralId
      ? commissionRatePerKg * totalKg
      : 0;

    const row: Prisma.SaleCreateInput = {
      amount: data.amount,
      exchange: Number(exchange.value),
      paid: false,
      paidAt: null,
      saleTerms: data.paid ? SaleTerms.CASH : SaleTerms.CREDIT,
      weight: totalKg,
      referralCommission,
      commissionState,
      commissionRatePerKg: customer?.referralId ? commissionRatePerKg : null,
      commissionCurrency: CommissionCurrency.USD,
      commissionCalculatedAt: customer?.referralId ? createdAt : null,
      ...(customer?.referralId && {
        commissionReferral: {
          connect: { id: customer.referralId },
        },
      }),
      exoneratedIva: data.exoneratedIva,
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
              amount: normalizeCurrencyAmount(Number(item.amount), data.currency),
              currency: data.currency,
              verified: false,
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
              exchange: Number(item.metadata.exchange),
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

    const packagesIds = data.packages.map((item) => item.id);
    const packagesBeforeStateChange = await this.prisma.package.findMany({
      where: { id: { in: packagesIds } },
      select: { id: true, status: true },
    });

    await this.prisma.package.updateMany({
      where: { id: { in: packagesIds } },
      data: {
        sold: true,
        delivery: !!delivery,
        status: delivery ? PackageStates.DELIVERY : PackageStates.PREPARING,
        lastStatusChange: new Date(),
      },
    });
    await registerPackageStatusChanges(
      this.prisma,
      packagesBeforeStateChange,
      delivery ? PackageStates.DELIVERY : PackageStates.PREPARING,
      loggedUser.id,
    );

    return sale;
  }

  async findOne(id: string) {
    const sale = this.prisma.sale.findFirst({
      where: { id },
      include: {
        user: true,
        packages: {
          include: {
            package: { select: { invoice: true } },
          },
        },
        deliveries: {
          include: {
            delivery: { select: { invoice: true } },
          },
        },
        extraItems: {
          include: { invoice: true },
        },
        payments: true,
      },
    });

    if (!sale) throw new NotFoundException('Sale not found');
    return sale;
  }

  async verifyPayment(id: string) {
    const sale = await this.findOne(id);

    if (sale.paid)
      throw new BadRequestException('Sale payments are already verified');

    await this.prisma.salePayment.updateMany({
      where: {
        saleId: id,
      },
      data: {
        verified: true,
      },
    });

    await this.prisma.sale.update({
      where: { id },
      data: {
        paid: true,
        paidAt: new Date(),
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

  async revertPackageToDeposit(packageId: string, user: User) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Obtener paquete con sus relaciones
      const pkg = await tx.package.findUnique({
        where: { id: packageId },
        include: {
          salePackages: {
            include: {
              sale: {
                include: { packages: { include: { package: true } } },
              },
            },
          },
          deliveryPackages: {
            include: {
              delivery: {
                include: {
                  packages: {
                    include: { package: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!pkg) {
        throw new NotFoundException('Package not found');
      }

      if (!pkg.salePackages.length) {
        throw new BadRequestException('Package is not linked to any sale');
      }

      if (pkg.salePackages.some((sp) => sp.sale.paid))
        throw new BadRequestException('Package payments are already verified');

      // 2. Cambiar estado a "EN_DEPOSITO" y marcar como no vendido
      await tx.package.update({
        where: { id: packageId },
        data: {
          status: PackageStates.IN_DEPOSIT,
          sold: false,
        },
      });

      // 2.1 Guardar cambio de estado
      await tx.packageStatusChange.create({
        data: {
          fromState: pkg.status,
          toState: PackageStates.IN_DEPOSIT,
          packageId: pkg.id,
          userId: user.id,
        },
      });

      for (const dp of pkg.deliveryPackages) {
        const delivery = dp.delivery;

        // Eliminar vínculo del paquete con el delivery
        await tx.deliveryPackages.delete({ where: { id: dp.id } });

        const remainingDeliveryPackages = delivery.packages.filter(
          (p) => p.package.id !== packageId,
        );

        if (remainingDeliveryPackages.length === 0) {
          // Si no quedan paquetes → eliminar delivery
          await tx.saleDelivery.deleteMany({
            where: { deliveryId: delivery.id },
          });
          await tx.delivery.delete({ where: { id: delivery.id } });
        } else {
          // Buscar el monto del paquete que se está removiendo
          const salePkg = await tx.salePackage.findFirst({
            where: { packageId: packageId },
          });

          const amountToSubtract = salePkg ? salePkg.amount : 0;

          // Restar el monto del paquete de itemsAmount y totalAmount
          await tx.delivery.update({
            where: { id: delivery.id },
            data: {
              itemsAmount: { decrement: amountToSubtract },
              totalAmount: { decrement: amountToSubtract },
            },
          });
        }
      }

      // 4. Procesar ventas
      for (const sp of pkg.salePackages) {
        const sale = sp.sale;

        // Eliminar vínculo del paquete con la venta
        await tx.salePackage.delete({ where: { id: sp.id } });

        const remainingSalePackages = sale.packages.filter(
          (p) => p.package.id !== packageId,
        );

        if (remainingSalePackages.length === 0) {
          // Eliminar la venta si no quedan paquetes
          await tx.saleDelivery.deleteMany({ where: { saleId: sale.id } });
          await tx.salePayment.deleteMany({ where: { saleId: sale.id } });
          await tx.sale.delete({ where: { id: sale.id } });
        } else {
          // Recalcular total de la venta
          const newTotal = remainingSalePackages.reduce(
            (acc, sp) => acc + sp.amount,
            0,
          );

          await tx.sale.update({
            where: { id: sale.id },
            data: { amount: newTotal },
          });
        }
      }

      return { success: true };
    });
  }

  async findActiveSaleIdByPackageId(packageId: string) {
    const links = await this.prisma.salePackage.findMany({
      where: {
        packageId,
        sale: { paid: false },
      },
      select: { saleId: true },
      distinct: ['saleId'],
    });

    if (!links.length) throw new NotFoundException('Package is not linked to any active sale');
    if (links.length > 1)
      throw new BadRequestException(
        'Package is linked to multiple active sales. Use /sales/:saleId/packages/:packageId',
      );

    return links[0].saleId;
  }

  async pendingOrders() {
    const orders = await this.prisma.sale.findMany({
      where: {
        packages: { some: { package: { status: 'PREPARING' } } },
      },
      select: {
        id: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            lastName: true,
            fullName: true,
            code: true,
          },
        },
        packages: { select: { package: { include: { user: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map(({ packages, ...rest }) => {
      return {
        ...rest,
        packages: packages.map((pkg) => pkg.package),
      };
    });
  }

  async findAll(params: SalesListDto) {
    const { from, to, search, delivery, verified, paymentMethod } = params;
    const where: Prisma.SaleWhereInput = {};

    if (delivery) {
      if (delivery === 'false') where.deliveries = { none: {} };
      else where.deliveries = { some: {} };
    }

    if (verified) where.paid = verified !== 'false';

    if (paymentMethod) {
      if (!Object.values(PaymentMethod).includes(paymentMethod as PaymentMethod))
        throw new BadRequestException('Invalid payment method');

      where.payments = {
        some: {
          method: paymentMethod as PaymentMethod,
        },
      };
    }

    if (search)
      where.OR = [
        {
          user: {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
              { document: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];

    if (from && to)
      where.createdAt = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.createdAt = { gte: startOfDay(from) };
    else if (to) where.createdAt = { lte: endOfDay(to) };

    return paginate<any>({
      model: this.prisma.sale,
      limit: params.limit,
      page: params.page,
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            fullName: true,
            code: true,
          },
        },
        packages: true,
        deliveries: true,
        extraItems: true,
        payments: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async updatePayments(saleId: string, payload: SalePayment[]) {
    const updatedSales: SalePayment[] = [];

    for (const payment of payload) {
      const result = await this.prisma.salePayment.update({
        where: { id: payment.id },
        data: {
          ...payment,
          amount: normalizeCurrencyAmount(payment.amount, payment.currency),
        },
      });
      updatedSales.push(result);
    }

    return updatedSales;
  }
}
