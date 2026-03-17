import { PackageStates } from '@prisma/client';
import { SalesRollbackRepository } from './sales.rollback.repository';

describe('SalesRollbackRepository consolidated auto-delivery rollback', () => {
  it('decrements sale and delivery totals including additional costs when removing one package', async () => {
    const tx = {
      salePackage: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'sale-package-1',
          amount: 10,
          package: {
            id: 'pkg-1',
            status: PackageStates.DELIVERY,
            additionalCosts: [{ cost: 2, deleted: false }],
            deliveryPackages: [
              {
                delivery: {
                  id: 'delivery-1',
                  deliveryAmount: 3,
                },
              },
            ],
          },
          sale: {
            id: 'sale-1',
            paid: false,
          },
        }),
        delete: jest.fn().mockResolvedValue({}),
        count: jest.fn().mockResolvedValue(1),
      },
      deliveryPackages: {
        deleteMany: jest.fn().mockResolvedValue({}),
        count: jest.fn().mockResolvedValue(1),
      },
      delivery: {
        update: jest.fn().mockResolvedValue({}),
      },
      sale: {
        update: jest.fn().mockResolvedValue({}),
      },
      package: {
        update: jest.fn().mockResolvedValue({}),
      },
      packageStatusChange: {
        create: jest.fn().mockResolvedValue({}),
      },
      saleExtraItem: {
        count: jest.fn().mockResolvedValue(0),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (callback) => callback(tx)),
    };
    const repository = Reflect.construct(SalesRollbackRepository, [prisma]);

    await repository.revertPackageFromSale('pkg-1', 'sale-1', { id: 'admin-1' });

    expect(tx.delivery.update).toHaveBeenCalledWith({
      where: { id: 'delivery-1' },
      data: {
        itemsAmount: { decrement: 10 },
        totalAmount: { decrement: 12 },
      },
    });
    expect(tx.sale.update).toHaveBeenCalledWith({
      where: { id: 'sale-1' },
      data: { amount: { decrement: 12 } },
    });
    expect(tx.package.update).toHaveBeenCalledWith({
      where: { id: 'pkg-1' },
      data: {
        status: PackageStates.IN_DEPOSIT,
        sold: false,
        delivery: false,
      },
    });
  });
});
