import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { calculatePackagePrice } from '@common/utils/calculate-package-price';
import { formatAsCurrency } from '@common/utils/format-currency';

export interface ResolveData {
  userId?: string;
  packageId?: string;
  otp?: string;
  deletedBy?: string;
  deletedAt?: Date;
  additionalCostId?: string;
}

@Injectable()
export class ContextResolverService {
  constructor(private prisma: PrismaService) {}

  async resolve(data: ResolveData): Promise<Record<string, any>> {
    const context: Record<string, any> = {};

    if (data.otp) context.otp = data.otp;

    let user: Prisma.UserGetPayload<{ include: { fees: true } }> | null = null;
    let pkg: Prisma.PackageGetPayload<{ include: { provider: true } }> | null =
      null;

    // 1. Resolver 'customer'
    if (data.userId) {
      user = await this.prisma.user.findUnique({
        where: { id: data.userId },
        include: { fees: true },
      });
      if (user) {
        context.customer = user.fullName;
      }
    }

    // 2. Resolver variables del paquete
    if (data.packageId) {
      pkg = await this.prisma.package.findUnique({
        where: { id: data.packageId },
        include: { provider: true },
      });
      if (pkg) {
        context.trackingId = pkg.trackingId;
        context.packageDescription = pkg.description;
        context.packageWeight = `${pkg.weight} Kg`;
      }
    }

    // 3. Resolver 'customer' si no vino pero el paquete sí
    if (pkg && !user && pkg.userId) {
      user = await this.prisma.user.findUnique({
        where: { id: pkg.userId },
        include: { fees: true },
      });
      if (user) {
        context.customer = user.fullName;
      }
    }

    // 4. Resolver precios
    if (pkg && user) {
      const { normalPrice, discountPrice } = calculatePackagePrice(pkg, user);
      const baseNormalGs = normalPrice * pkg.exchange;
      const baseDiscountGs = discountPrice * pkg.exchange;

      const additionalCosts = await this.prisma.packageAdditionalCost.findMany({
        where: {
          packageId: pkg.id,
          deleted: false,
        },
        select: {
          cost: true,
          exchange: true,
        },
      });

      const additionalUsd = additionalCosts.reduce(
        (sum, cost) => sum + cost.cost,
        0,
      );
      const additionalGs = additionalCosts.reduce(
        (sum, cost) => sum + cost.cost * (cost.exchange || pkg.exchange),
        0,
      );

      context.normalPrice = formatAsCurrency(baseNormalGs);
      context.discountPrice = formatAsCurrency(baseDiscountGs);
      context.normalPriceWithAdditional = formatAsCurrency(
        baseNormalGs + additionalGs,
      );
      context.discountPriceWithAdditional = formatAsCurrency(
        baseDiscountGs + additionalGs,
      );
      context.additionalPrice = formatAsCurrency(additionalGs);
      context.additionalPriceUsd = formatAsCurrency(additionalUsd, 'USD');
      context.additionalCostsCount = additionalCosts.length;
      context.hasAdditionalCosts = additionalGs > 0;
    }

    // 5. Resolver información de eliminación
    if (data.deletedBy) {
      const deletedByUser = await this.prisma.user.findUnique({
        where: { id: data.deletedBy },
        select: { fullName: true, email: true, code: true },
      });
      if (deletedByUser) {
        context.deletedBy = deletedByUser.fullName;
        context.deletedByEmail = deletedByUser.email;
        context.deletedByCode = deletedByUser.code;
      }
    }

    if (data.deletedAt) {
      context.deletedAt = data.deletedAt.toLocaleString('es-PY', {
        dateStyle: 'long',
        timeStyle: 'short',
      });
    }

    // 6. Resolver información adicional del paquete si existe
    if (pkg) {
      context.packageStatus = pkg.status;
      if (pkg.provider) {
        context.providerName = pkg.provider.name;
      }
      if (pkg.userId && !user) {
        // Si hay userId pero no se resolvió el user antes, intentar resolverlo
        const packageUser = await this.prisma.user.findUnique({
          where: { id: pkg.userId },
          select: { fullName: true, code: true, email: true },
        });
        if (packageUser) {
          context.customer = packageUser.fullName;
          context.customerCode = packageUser.code;
          context.customerEmail = packageUser.email;
        }
      } else if (user) {
        context.customerCode = user.code;
        context.customerEmail = user.email;
      }
    }

    if (data.additionalCostId) {
      const additionalCost = await this.prisma.packageAdditionalCost.findUnique({
        where: { id: data.additionalCostId },
        include: {
          createdByUser: {
            select: { fullName: true, email: true, code: true },
          },
          deletedByUser: {
            select: { fullName: true, email: true, code: true },
          },
        },
      });

      if (additionalCost) {
        context.additionalCostDescription = additionalCost.description;
        context.additionalCostUsd = formatAsCurrency(additionalCost.cost, 'USD');
        context.additionalCostPyg = formatAsCurrency(additionalCost.cost * additionalCost.exchange, 'PYG');
        context.additionalCostExchange = additionalCost.exchange.toLocaleString('es-PY', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        });
        context.additionalCostCreatedAt = additionalCost.createdAt.toLocaleString('es-PY', {
          dateStyle: 'long',
          timeStyle: 'short',
        });

        if (additionalCost.createdByUser) {
          context.additionalCostCreatedBy = additionalCost.createdByUser.fullName;
          context.additionalCostCreatedByEmail = additionalCost.createdByUser.email;
          context.additionalCostCreatedByCode = additionalCost.createdByUser.code;
        }

        if (additionalCost.deleted && additionalCost.deletedAt) {
          context.additionalCostDeleted = true;
          context.additionalCostDeletedAt = additionalCost.deletedAt.toLocaleString('es-PY', {
            dateStyle: 'long',
            timeStyle: 'short',
          });

          if (additionalCost.deletedByUser) {
            context.additionalCostDeletedBy = additionalCost.deletedByUser.fullName;
            context.additionalCostDeletedByEmail = additionalCost.deletedByUser.email;
            context.additionalCostDeletedByCode = additionalCost.deletedByUser.code;
          }
        }
      }
    }

    return context;
  }
}
