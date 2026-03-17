import { DeliveriesRollbackService } from './deliveries.rollback.repository';

describe('DeliveriesRollbackService consolidated totals', () => {
  it('decrements delivery totalAmount including additional costs when unlinking a package', async () => {
    const tx = {
      deliveryPackages: {
        findFirst: jest.fn().mockResolvedValue({
          deliveryId: 'delivery-1',
          packageId: 'pkg-1',
        }),
        deleteMany: jest.fn().mockResolvedValue({}),
      },
      salePackage: {
        findFirst: jest.fn().mockResolvedValue({
          amount: 10,
          sale: { paid: false },
          package: {
            status: 'DELIVERY',
            additionalCosts: [{ cost: 2, deleted: false }],
          },
          packageId: 'pkg-1',
        }),
      },
      package: {
        update: jest.fn().mockResolvedValue({}),
      },
      packageStatusChange: {
        create: jest.fn().mockResolvedValue({}),
      },
      delivery: {
        update: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn().mockResolvedValue({
          id: 'delivery-1',
          packages: [{ id: 'still-linked' }],
        }),
      },
      sale: {
        update: jest.fn().mockResolvedValue({}),
      },
      saleDelivery: {
        deleteMany: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (callback) => callback(tx)),
    };
    const service = Reflect.construct(DeliveriesRollbackService, [prisma]);

    await service.revertPackage('delivery-1', 'pkg-1', 'sale-1', { id: 'admin-1' });

    expect(tx.delivery.update).toHaveBeenCalledWith({
      where: { id: 'delivery-1' },
      data: {
        itemsAmount: { decrement: 10 },
        totalAmount: { decrement: 12 },
      },
    });
  });
});
