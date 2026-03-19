import { PackageStates } from '@prisma/client';
import { PackagesService } from './packages.service';

function flushAsyncWork() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('PackagesService auto-delivery consolidation', () => {
  function createService() {
    const mailService = { sendMail: jest.fn() };
    const whatsappService = {
      sendInDepositTemplateWithFallback: jest.fn(),
      sendAutoDeliveryCreatedTemplate: jest.fn(),
    };
    const settingsService = { getHolidays: jest.fn(), getExchange: jest.fn() };
    const packagesRepository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findMany: jest.fn(),
      changeState: jest.fn(),
      userInDepositPackagesSummary: jest.fn(),
      userInDepositPackages: jest.fn(),
      summary: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      linkToInvoice: jest.fn(),
    };
    const commissionsService = { resolveCommissionRate: jest.fn() };
    const prisma = {
      packageStatusChange: { create: jest.fn() },
      user: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
      package: { findUnique: jest.fn(), updateMany: jest.fn() },
      delivery: { findFirst: jest.fn(), findUnique: jest.fn() },
      deliveryProvider: { findFirst: jest.fn() },
      providerZonePrice: { findFirst: jest.fn() },
      $transaction: jest.fn(),
    };

    const service = Reflect.construct(PackagesService, [
      mailService,
      whatsappService,
      settingsService,
      packagesRepository,
      commissionsService,
      prisma,
    ]);

    return {
      service,
      dependencies: {
        mailService,
        whatsappService,
        settingsService,
        packagesRepository,
        commissionsService,
        prisma,
      },
    };
  }

  it('routes consolidated auto-delivery groups and regular packages separately', async () => {
    const { service } = createService();

    const actor = {
      id: 'admin-1',
    };
    const packages = [
      {
        id: 'pkg-auto-1',
        trackingId: 'AUTO-1',
        userId: 'user-1',
        status: PackageStates.IN_DEPOSIT,
        sold: false,
        user: {
          id: 'user-1',
          active: true,
          fullName: 'Ana Auto',
          code: 'UB001',
          countryCode: '595',
          phone: '981111111',
          email: 'ana@example.com',
        },
      },
      {
        id: 'pkg-auto-2',
        trackingId: 'AUTO-2',
        userId: 'user-1',
        status: PackageStates.IN_DEPOSIT,
        sold: false,
        user: {
          id: 'user-1',
          active: true,
          fullName: 'Ana Auto',
          code: 'UB001',
          countryCode: '595',
          phone: '981111111',
          email: 'ana@example.com',
        },
      },
      {
        id: 'pkg-regular',
        trackingId: 'REG-1',
        userId: 'user-2',
        status: PackageStates.IN_DEPOSIT,
        sold: false,
        user: {
          id: 'user-2',
          active: true,
          fullName: 'Rene Regular',
          code: 'UB002',
          countryCode: '595',
          phone: '982222222',
          email: 'rene@example.com',
        },
      },
    ];
    const autoDeliveryGroups = [
      {
        userId: 'user-1',
        deliveryId: 'delivery-1',
        packageIds: ['pkg-auto-1', 'pkg-auto-2'],
      },
    ];

    const processAutoDelivery = jest.fn().mockResolvedValue({
      processedPackageIds: new Set(['pkg-auto-1', 'pkg-auto-2']),
      groups: autoDeliveryGroups,
    });
    const getGlobalValues = jest.fn().mockResolvedValue({ exchange: 7100 });
    const getUniqueRecipientUsers = jest
      .fn()
      .mockReturnValue([packages[2].user]);
    const notifyRegularInDepositByEmail = jest
      .fn()
      .mockResolvedValue(undefined);
    const notifyRegularInDepositByWhatsapp = jest
      .fn()
      .mockResolvedValue(undefined);
    const notifyAutoDeliveredByEmail = jest.fn().mockResolvedValue(undefined);
    const notifyAutoDeliveredByWhatsapp = jest
      .fn()
      .mockResolvedValue(undefined);

    Object.defineProperty(service, 'processAutoDelivery', {
      value: processAutoDelivery,
    });
    Object.defineProperty(service, 'getGlobalValues', {
      value: getGlobalValues,
    });
    Object.defineProperty(service, 'getUniqueRecipientUsers', {
      value: getUniqueRecipientUsers,
    });
    Object.defineProperty(service, 'notifyRegularInDepositByEmail', {
      value: notifyRegularInDepositByEmail,
    });
    Object.defineProperty(service, 'notifyRegularInDepositByWhatsapp', {
      value: notifyRegularInDepositByWhatsapp,
    });
    Object.defineProperty(service, 'notifyAutoDeliveredByEmail', {
      value: notifyAutoDeliveredByEmail,
    });
    Object.defineProperty(service, 'notifyAutoDeliveredByWhatsapp', {
      value: notifyAutoDeliveredByWhatsapp,
    });

    Reflect.get(service, 'handleInDepositStateAsync').call(
      service,
      packages,
      actor,
    );
    await flushAsyncWork();
    await flushAsyncWork();

    expect(notifyRegularInDepositByEmail).toHaveBeenCalledWith(
      [packages[2]],
      7100,
      actor,
    );
    expect(notifyRegularInDepositByWhatsapp).toHaveBeenCalledWith(
      [packages[2].user],
      actor,
    );
    expect(notifyAutoDeliveredByEmail).toHaveBeenCalledWith(
      autoDeliveryGroups,
      actor,
    );
    expect(notifyAutoDeliveredByWhatsapp).toHaveBeenCalledWith(
      autoDeliveryGroups,
      actor,
    );
  });

  it('passes email traceability metadata for regular IN_DEPOSIT notifications', async () => {
    const { service, dependencies } = createService();
    const actor = {
      id: 'admin-1',
    };
    const pkg = {
      id: 'pkg-regular',
      trackingId: 'REG-1',
      userId: 'user-2',
      user: {
        id: 'user-2',
        active: true,
        email: 'rene@example.com',
      },
    };

    await Reflect.get(service, 'notifyByEmail').call(
      service,
      [pkg],
      7100,
      actor,
    );

    expect(dependencies.mailService.sendMail).toHaveBeenCalledWith(
      'rene@example.com',
      'package-in-deposit',
      actor,
      expect.objectContaining({
        userId: 'user-2',
        packageId: 'pkg-regular',
        flowType: 'PACKAGE_IN_DEPOSIT',
        triggerSource: 'PACKAGE_STATE_CHANGE',
      }),
    );
  });

  it('builds a consolidated auto-delivery notification payload with differentiated totals by payment method', async () => {
    const { service, dependencies } = createService();

    dependencies.prisma.delivery.findUnique.mockResolvedValue({
      id: 'delivery-1',
      deliveryAmount: 3,
      exchange: 7000,
      scheduleDate: new Date('2026-03-20T00:00:00.000Z'),
      scheduleStartTime: new Date('2026-03-20T16:00:00.000Z'),
      scheduleEndTime: new Date('2026-03-20T20:00:00.000Z'),
      userAddress: {
        address: 'Av. Siempre Viva 123',
        city: {
          name: 'ASUNCION',
        },
      },
      packages: [
        {
          package: {
            id: 'pkg-1',
            trackingId: 'AUTO-1',
            weight: 2,
            exchange: 7000,
            provider: {
              id: 'provider-1',
              normalFee: 10,
              extraFee: 12,
            },
            additionalCosts: [{ cost: 5, exchange: 7000 }],
            user: {
              id: 'user-1',
              fullName: 'Ana Auto',
              feeType: 'STANDARD',
              fees: [],
            },
          },
        },
        {
          package: {
            id: 'pkg-2',
            trackingId: 'AUTO-2',
            weight: 1,
            exchange: 7000,
            provider: {
              id: 'provider-1',
              normalFee: 10,
              extraFee: 12,
            },
            additionalCosts: [{ cost: 2, exchange: 7000 }],
            user: {
              id: 'user-1',
              fullName: 'Ana Auto',
              feeType: 'STANDARD',
              fees: [],
            },
          },
        },
      ],
    });

    const payload = await Reflect.get(
      service,
      'getAutoDeliveryNotificationPayload',
    ).call(service, 'delivery-1');

    expect(payload).toMatchObject({
      deliveryId: 'delivery-1',
      packagesCount: 2,
      address: 'Av. Siempre Viva 123',
      scheduleDate: expect.any(String),
      scheduleTimeRange: '13:00 a 17:00',
      deliveryAmountGs: 21000,
      totalNormalGs: 322000,
      totalDiscountGs: 280000,
    });
  });

  it('groups packages by user before attempting auto-delivery', async () => {
    const { service, dependencies } = createService();
    const actor = { id: 'admin-1' };
    const packages = [
      { id: 'pkg-a1', userId: 'user-a' },
      { id: 'pkg-a2', userId: 'user-a' },
      { id: 'pkg-b1', userId: 'user-b' },
      { id: 'pkg-no-user', userId: null },
    ];

    dependencies.prisma.deliveryProvider.findFirst.mockResolvedValue({
      id: 'provider-1',
      name: 'Tercerizado',
    });
    dependencies.settingsService.getHolidays.mockResolvedValue([]);

    const tryAutoDeliverUserPackages = jest
      .fn()
      .mockResolvedValueOnce({
        userId: 'user-a',
        deliveryId: 'delivery-a',
        packageIds: ['pkg-a1', 'pkg-a2'],
      })
      .mockResolvedValueOnce(null);

    Object.defineProperty(service, 'tryAutoDeliverUserPackages', {
      value: tryAutoDeliverUserPackages,
    });

    const result = await Reflect.get(service, 'processAutoDelivery').call(
      service,
      packages,
      actor,
    );

    expect(tryAutoDeliverUserPackages).toHaveBeenCalledTimes(2);
    expect(tryAutoDeliverUserPackages).toHaveBeenNthCalledWith(
      1,
      ['pkg-a1', 'pkg-a2'],
      'provider-1',
      [],
      actor,
    );
    expect(tryAutoDeliverUserPackages).toHaveBeenNthCalledWith(
      2,
      ['pkg-b1'],
      'provider-1',
      [],
      actor,
    );
    expect(result).toEqual({
      processedPackageIds: new Set(['pkg-a1', 'pkg-a2']),
      groups: [
        {
          userId: 'user-a',
          deliveryId: 'delivery-a',
          packageIds: ['pkg-a1', 'pkg-a2'],
        },
      ],
    });
  });

  it('maps regular in-deposit summary totals to whatsapp differentiated totals', async () => {
    const { service, dependencies } = createService();
    const recipient = {
      id: 'user-1',
      active: true,
      code: 'UB001',
      fullName: 'Ana Regular',
      countryCode: '595',
      phone: '981111111',
    };
    const actor = { id: 'admin-1' };

    dependencies.packagesRepository.userInDepositPackagesSummary.mockResolvedValue(
      {
        count: 3,
        totalUsd: {
          totalNormalGs: 145000,
          totalDiscountGs: 138000,
          totalNormalWithAdditionalGs: 165000,
          totalDiscountWithAdditionalGs: 158000,
        },
      },
    );

    await Reflect.get(service, 'notifyByWhatsapp').call(
      service,
      [recipient],
      actor,
    );

    expect(
      dependencies.whatsappService.sendInDepositTemplateWithFallback,
    ).toHaveBeenCalledWith(
      recipient,
      '+595981111111',
      3,
      {
        totalNormalGs: 165000,
        totalDiscountGs: 158000,
      },
      actor,
    );
  });
});
