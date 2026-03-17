import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

import {
  Delivery,
  DeliveryPackages,
  PackageStates,
  Prisma,
  Sale,
  SaleDelivery,
  SalePackage,
  User,
} from '@prisma/client';

type DetailedDelivery = Delivery & { packages: DeliveryPackages[], saleDeliveries: SaleDelivery[] }
type DetailedSale = Sale & { packages: SalePackage[], extraItems: unknown[], deliveries: SaleDelivery[] }

@Injectable()
export class SalesRollbackRepository {
  constructor(
    private prisma: PrismaService,
  ) { }

  private async unlinkAllPackagesFromDeliveryAndDeleteTheDelivery(tx: Prisma.TransactionClient, delivery: DetailedDelivery, saleId: string, user: User) {
    await tx.package.updateMany({
      where: { id: { in: delivery.packages.map((p) => p.packageId) } },
      data: {
        status: 'PROCESSING'
      }
    })

    await tx.packageStatusChange.createMany({
      data: delivery.packages.map((pkg) => {
        return {
          fromState: 'DELIVERY',
          toState: 'PROCESSING',
          packageId: pkg.packageId,
          userId: user.id
        }
      })
    })

    await tx.deliveryPackages.deleteMany({
      where: { deliveryId: delivery.id }
    })
    await tx.saleDelivery.deleteMany({
      where: { deliveryId: delivery.id }
    })

    await tx.sale.update({
      where: { id: saleId },
      data: {
        amount: { decrement: delivery.deliveryAmount }
      }
    })

    return tx.delivery.delete({ where: { id: delivery.id } })
  }

  private async deleteEmptySale(tx: Prisma.TransactionClient, sale: DetailedSale, user: User) {
    await tx.packageStatusChange.createMany({
      data: sale.packages.map((pkg) => {
        return {
          fromState: 'PROCESSING',
          toState: 'IN_DEPOSIT',
          packageId: pkg.packageId,
          userId: user.id,
        }
      })
    })

    await tx.package.updateMany({
      where: { id: { in: sale.packages.map((pkg) => pkg.packageId) } },
      data: {
        sold: false,
        status: 'IN_DEPOSIT',
        delivery: false,
        lastStatusChange: new Date()
      }
    })

    // Eliminar registros relacionados antes de borrar la venta
    await tx.salePayment.deleteMany({ where: { saleId: sale.id } })
    await tx.saleDelivery.deleteMany({ where: { saleId: sale.id } })
    await tx.salePackage.deleteMany({ where: { saleId: sale.id } })
    await tx.saleExtraItem.deleteMany({ where: { saleId: sale.id } })

    return await tx.sale.delete({
      where: { id: sale.id }
    })
  }

  private async deleteEmptyDelivery(tx: Prisma.TransactionClient, delivery: Delivery, saleId: string) {
    await tx.saleDelivery.deleteMany({
      where: { deliveryId: delivery.id, saleId }
    })

    await tx.sale.update({
      where: { id: saleId },
      data: { amount: { decrement: delivery.deliveryAmount } }
    })

    return tx.delivery.delete({ where: { id: delivery.id } })
  }

  // Public methods used from controller

  async revertDeliveryFromSale(deliveryId: string, saleId: string, user: User) {
    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
        include: {
          packages: true,
          saleDeliveries: { where: { saleId } },
        }
      })

      if (!delivery) throw new NotFoundException("Delivery not found")
      if (!delivery.saleDeliveries.length) throw new BadRequestException("Delivery is not linked to the specified sale")
      if (!delivery.packages.length) throw new BadRequestException("Delivery has no linked packages")

      await this.unlinkAllPackagesFromDeliveryAndDeleteTheDelivery(tx, delivery, saleId, user)
      return { status: 'DELETED', message: 'Delivery removed successfully' }
    })
  }

  async revertExtraItemFromSale(extraItemId: string, saleId: string, user: User) {
    return this.prisma.$transaction(async (tx) => {
      const extraItem = await tx.saleExtraItem.findFirst({
        where: {
          id: extraItemId,
          saleId,
        },
      })

      if (!extraItem) throw new NotFoundException("Extra item not found in the specified sale")

      await tx.sale.update({
        where: { id: saleId },
        data: { amount: { decrement: extraItem.amount } }
      })

      await tx.saleExtraItem.delete({
        where: { id: extraItemId }
      })

      const sale = await tx.sale.findUnique({
        where: { id: saleId },
        include: {
          extraItems: true,
          deliveries: { include: { delivery: { include: { packages: true, saleDeliveries: true } } } },
          packages: true,
        }
      })

      const isEmpty = !sale.packages.length && !sale.extraItems.length

      if (isEmpty) {
        if (sale.deliveries.length) {
          for (const saleDelivery of sale.deliveries) {
            const detailedDelivery = saleDelivery.delivery as DetailedDelivery;
            await this.unlinkAllPackagesFromDeliveryAndDeleteTheDelivery(tx, detailedDelivery, sale.id, user);
          }
        }

        await this.deleteEmptySale(tx, sale, user)
        return { status: 'DELETED', message: 'Extra item removed and sale was deleted' }
      }

      return { status: 'UPDATED', message: 'Extra item removed successfully' }
    })
  }

  async revertPackageFromSale(packageId: string, saleId: string, user: User) {
    return this.prisma.$transaction(async (tx) => {
      const salePackage = await tx.salePackage.findFirst({
        where: { packageId, saleId },
        include: {
          package: {
            include: {
              additionalCosts: {
                where: { deleted: false },
                select: {
                  cost: true,
                },
              },
              deliveryPackages: { include: { delivery: true } },
            },
          },
          sale: true,
        },
      });

      if (!salePackage) throw new NotFoundException('Package is not linked to the specified sale');
      const { package: pkg, sale, amount: packageAmount } = salePackage;
      const additionalAmount = pkg.additionalCosts.reduce(
        (sum, additionalCost) => sum + additionalCost.cost,
        0,
      );
      const totalAmountToSubtract = packageAmount + additionalAmount;

      if (pkg.status === 'DELIVERED') throw new BadRequestException('Package is already in DELIVERED state');
      if (sale.paid) throw new BadRequestException('Sale payments are already verified');

      const deliveryLink = pkg.deliveryPackages[0];
      if (deliveryLink) {
        const delivery = deliveryLink.delivery;

        await tx.deliveryPackages.deleteMany({ where: { packageId, deliveryId: delivery.id } });
        await tx.delivery.update({
          where: { id: delivery.id },
          data: {
            itemsAmount: { decrement: packageAmount },
            totalAmount: { decrement: totalAmountToSubtract },
          }
        });

        const remainingPackagesCount = await tx.deliveryPackages.count({ where: { deliveryId: delivery.id } });
        if (remainingPackagesCount === 0) {
          await this.deleteEmptyDelivery(tx, delivery, saleId);
        }
      }

      await tx.salePackage.delete({ where: { id: salePackage.id } });
      await tx.sale.update({
        where: { id: saleId },
        data: { amount: { decrement: totalAmountToSubtract } }
      });

      await tx.package.update({
        where: { id: packageId },
        data: {
          status: PackageStates.IN_DEPOSIT,
          sold: false,
          delivery: false,
        },
      });
      await tx.packageStatusChange.create({
        data: {
          fromState: pkg.status,
          toState: PackageStates.IN_DEPOSIT,
          packageId: pkg.id,
          userId: user.id,
        },
      });


      const remainingPackagesInSale = await tx.salePackage.count({ where: { saleId } });
      const remainingExtraItemsInSale = await tx.saleExtraItem.count({ where: { saleId } });

      if (remainingPackagesInSale === 0 && remainingExtraItemsInSale === 0) {
        const finalSaleState = await tx.sale.findUnique({
          where: { id: saleId },
          include: { packages: true, extraItems: true, deliveries: true }
        })
        await this.deleteEmptySale(tx, finalSaleState, user);
        return { status: 'DELETED', message: 'Package unlinked and sale was deleted' };
      }

      return { status: 'UPDATED', message: 'Package unlinked from sale successfully' };
    });
  }
}
