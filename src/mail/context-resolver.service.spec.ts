import { formatAsCurrency } from '@common/utils/format-currency';
import { ContextResolverService } from './context-resolver.service';

describe('ContextResolverService auto-delivery notification context', () => {
  it('resolves consolidated delivery schedule and differentiated totals by payment method for auto delivery emails', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          fullName: 'Ana Auto',
          code: 'UB001',
          email: 'ana@example.com',
          feeType: 'STANDARD',
          fees: [],
        }),
      },
      package: {
        findUnique: jest.fn(),
      },
      packageAdditionalCost: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      delivery: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'delivery-1',
          deliveryAmount: 3,
          exchange: 7000,
          scheduleDate: new Date('2026-03-20T00:00:00.000Z'),
          scheduleStartTime: new Date('2026-03-20T16:00:00.000Z'),
          scheduleEndTime: new Date('2026-03-20T20:00:00.000Z'),
          packages: [
            {
              package: {
                id: 'pkg-1',
                trackingId: 'AUTO-1',
                description: 'Auriculares',
                weight: 2,
                exchange: 7000,
                userId: 'user-1',
                provider: {
                  id: 'provider-1',
                  normalFee: 10,
                  extraFee: 12,
                },
                additionalCosts: [{ cost: 5, exchange: 7000 }],
                user: {
                  id: 'user-1',
                  fullName: 'Ana Auto',
                  code: 'UB001',
                  email: 'ana@example.com',
                  feeType: 'STANDARD',
                  fees: [],
                },
              },
            },
            {
              package: {
                id: 'pkg-2',
                trackingId: 'AUTO-2',
                description: 'Teclado',
                weight: 1,
                exchange: 7000,
                userId: 'user-1',
                provider: {
                  id: 'provider-1',
                  normalFee: 10,
                  extraFee: 12,
                },
                additionalCosts: [{ cost: 2, exchange: 7000 }],
                user: {
                  id: 'user-1',
                  fullName: 'Ana Auto',
                  code: 'UB001',
                  email: 'ana@example.com',
                  feeType: 'STANDARD',
                  fees: [],
                },
              },
            },
          ],
          userAddress: {
            address: 'Av. Siempre Viva 123',
            city: {
              name: 'ASUNCION',
            },
          },
        }),
      },
    };

    const service = Reflect.construct(ContextResolverService, [prisma]);
    const payload = {
      deliveryId: 'delivery-1',
    };

    const context = await service.resolve(payload);

    expect(context.autoDeliveryAddress).toBe('Av. Siempre Viva 123');
    expect(context.autoDeliveryCity).toBe('ASUNCION');
    expect(context.autoDeliveryPackagesCount).toBe(2);
    expect(context.autoDeliveryBaseNormalPrice).toBe(formatAsCurrency(252000));
    expect(context.autoDeliveryBaseDiscountPrice).toBe(
      formatAsCurrency(210000),
    );
    expect(context.autoDeliveryAdditionalPrice).toBe(formatAsCurrency(49000));
    expect(context.autoDeliveryDeliveryPrice).toBe(formatAsCurrency(21000));
    expect(context.autoDeliveryTotalNormalPrice).toBe(
      formatAsCurrency(322000),
    );
    expect(context.autoDeliveryTotalDiscountPrice).toBe(
      formatAsCurrency(280000),
    );
    expect(context.hasAutoDeliveryAdditionalCosts).toBe(true);
    expect(context.autoDeliveryScheduleDate).toContain('2026');
    expect(context.autoDeliveryScheduleStartHour).toContain('13');
    expect(context.autoDeliveryScheduleEndHour).toContain('17');
  });
});
