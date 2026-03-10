import { SalesService } from './sales.service';

describe('SalesService', () => {
  describe('findOne', () => {
    it('returns canonical totals derived from persisted item snapshots', async () => {
      const salesRepository = {
        findOne: jest.fn().mockResolvedValue({
          id: 'sale-1',
          userId: 'user-1',
          amount: 20.5,
          exchange: 6700,
          paid: false,
          paidAt: null,
          saleTerms: 'CASH',
          weight: 1,
          creditDays: 0,
          referralCommission: 0,
          commissionState: 'NOT_APPLICABLE',
          createdAt: new Date('2026-03-10T00:00:00.000Z'),
          updatedAt: new Date('2026-03-10T00:00:00.000Z'),
          createdBy: 'user-2',
          exoneratedIva: false,
          user: {
            id: 'user-1',
            code: 'UB95330',
            name: 'Tanya',
            lastName: 'Thompson',
          },
          createdByUser: {
            id: 'user-2',
          },
          packages: [
            {
              packageId: 'pkg-1',
              amount: 18.45,
              exchange: 6700,
              description: 'BOTELLA',
              package: { invoice: null },
            },
            {
              packageId: 'pkg-2',
              amount: 2.05,
              exchange: 6620,
              description: 'ACCESORIOS',
              package: { invoice: null },
            },
          ],
          deliveries: [],
          extraItems: [
            {
              id: 'extra-1',
              amount: 0.3,
              description: 'Costo adicional por tiempo en deposito',
              invoice: null,
            },
          ],
          payments: [
            {
              id: 'payment-1',
              currency: 'PYG',
              amount: 124713,
              verified: false,
            },
          ],
        }),
      };

      const service = new SalesService(
        { getExchange: jest.fn() } as any,
        {} as any,
        {} as any,
        salesRepository as any,
        {} as any,
        {} as any,
        {} as any,
      );

      const result = await service.findOne('sale-1');

      expect(result.amountGs).toBe(139196);
      expect(result.totalWithDiscountGs).toBe(139196);
      expect(result.items[0].priceGs).toBe(123615);
      expect(result.items[1].priceGs).toBeCloseTo(13571, 6);
      expect(result.items[2].priceGs).toBe(2010);
    });
  });
});
