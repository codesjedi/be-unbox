import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@db/prisma/prisma.service";
import { Delivery, Prisma, SalePackage, User } from "@prisma/client";

@Injectable()
export class DeliveriesRollbackService {
  constructor(private prisma: PrismaService) { }

  private async unlinkPackageFromDelivery(
    tx: Prisma.TransactionClient,
    deliveryId: string,
    pkg: SalePackage & {
      package: {
        additionalCosts: {
          cost: number;
        }[];
      };
    },
    user: User,
  ) {
    const additionalAmount = pkg.package.additionalCosts.reduce(
      (sum, additionalCost) => sum + additionalCost.cost,
      0,
    );

    await tx.deliveryPackages.deleteMany({
      where: {
        deliveryId,
        packageId: pkg.packageId,
      }
    })

    await tx.package.update({
      where: { id: pkg.packageId },
      data: {
        status: 'PROCESSING'
      }
    })

    await tx.packageStatusChange.create({
      data: {
        fromState: 'DELIVERY',
        toState: 'PROCESSING',
        packageId: pkg.packageId,
        userId: user.id
      }
    })

    return await tx.delivery.update({
      where: { id: deliveryId },
      data: {
        itemsAmount: { decrement: pkg.amount },
        totalAmount: { decrement: pkg.amount + additionalAmount },
      }
    })
  }

  private async deleteEmptyDelivery(tx: Prisma.TransactionClient, delivery: Delivery, saleId: string) {
    await tx.sale.update({
      where: { id: saleId },
      data: {
        amount: { decrement: delivery.deliveryAmount }
      }
    })
    
    await tx.saleDelivery.deleteMany({
      where: {
        saleId,
        deliveryId: delivery.id
      }
    })

    return tx.delivery.delete({
      where: { id: delivery.id }
    })
  }

  /**
   * Unlink package from delivery but package stays linked to sale
   */
  async revertPackage(deliveryId: string, packageId: string, saleId: string, user: User) {
    return this.prisma.$transaction(async (tx) => {
      const deliveryPackage = await tx.deliveryPackages.findFirst({
        where: {
          deliveryId,
          packageId,
        }
      })

      if (!deliveryPackage) 
        throw new BadRequestException('Package is not linked to given deliveryId')

      const pkg = await tx.salePackage.findFirst({
        where: {
          packageId,
          saleId
        },
        include: {
          sale: true,
          package: {
            include: {
              additionalCosts: {
                where: { deleted: false },
                select: {
                  cost: true,
                },
              },
            },
          }
        }
      })
      
      if (!pkg) throw new NotFoundException('Package is not linked to a sale')

      if (pkg.sale.paid)
        throw new BadRequestException('Package payments are already verified')

      if (pkg.package.status !== 'DELIVERY')
        throw new BadRequestException('Package is not in DELIVERY state')
        
      await this.unlinkPackageFromDelivery(tx, deliveryId, pkg, user)

      const updatedDelivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
        include: { packages: true }
      })

      if (!updatedDelivery.packages.length) {
        await this.deleteEmptyDelivery(tx, updatedDelivery, saleId)
        return { status: 'DELETED', message: 'Package was unlinked and the delivery deleted' }
      }

      return { status: 'UPDATED', message: 'Package unlinked from delivery' }
    })
  }
}
