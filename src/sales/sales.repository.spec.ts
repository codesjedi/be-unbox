import { PaymentMethod } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import { SalesRepository } from './sales.repository';

describe('SalesRepository', () => {
  const buildRepository = () => {
    const sale = {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    };

    const repository = new SalesRepository(
      {} as any,
      {} as any,
      { sale } as any,
    );

    return { repository, sale };
  };

  it('filters sales by any matching payment method so mixed-payment sales are included', async () => {
    const { repository, sale } = buildRepository();

    await repository.findAll({
      page: 1,
      limit: 20,
      paymentMethod: PaymentMethod.CARD,
    } as any);

    expect(sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          payments: {
            some: {
              method: PaymentMethod.CARD,
            },
          },
        }),
      }),
    );
    expect(sale.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          payments: {
            some: {
              method: PaymentMethod.CARD,
            },
          },
        }),
      }),
    );
  });

  it('composes payment method with the existing sales filters', async () => {
    const { repository, sale } = buildRepository();

    await repository.findAll({
      page: 2,
      limit: 10,
      delivery: 'true',
      verified: 'true',
      paymentMethod: PaymentMethod.BANK_TRANSFER,
    } as any);

    expect(sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
        where: expect.objectContaining({
          paid: true,
          deliveries: { some: {} },
          payments: {
            some: {
              method: PaymentMethod.BANK_TRANSFER,
            },
          },
        }),
      }),
    );
  });

  it('rejects unsupported payment method values before querying Prisma', async () => {
    const { repository, sale } = buildRepository();

    await expect(
      repository.findAll({
        page: 1,
        limit: 20,
        paymentMethod: 'CRYPTO',
      } as any),
    ).rejects.toThrow(BadRequestException);

    expect(sale.findMany).not.toHaveBeenCalled();
    expect(sale.count).not.toHaveBeenCalled();
  });
});
