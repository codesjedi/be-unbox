import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { calculatePackagePrice } from '@common/utils/calculate-package-price';
import { formatAsCurrency } from '@common/utils/format-currency';

export interface ResolveData {
  userId?: string;
  packageId?: string;
  otp?: string;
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
      context.normalPrice = formatAsCurrency(normalPrice * pkg.exchange);
      context.discountPrice = formatAsCurrency(discountPrice * pkg.exchange);
    }

    return context;
  }
}
