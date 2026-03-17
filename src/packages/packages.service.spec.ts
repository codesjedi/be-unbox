import { PackageStates } from '@prisma/client';
import { PackagesService } from './packages.service';

function flushAsyncWork() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe('PackagesService auto-delivery notification routing', () => {
  function createService() {
    const mailService = { sendMail: jest.fn() };
    const whatsappService = {
      sendInDepositTemplateWithFallback: jest.fn(),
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
      user: { findUnique: jest.fn(), findMany: jest.fn() },
      package: { findUnique: jest.fn() },
      deliveryProvider: { findFirst: jest.fn() },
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

  it('routes auto-delivered packages through dedicated email and whatsapp notifications', async () => {
    const { service } = createService();

    const actor = {
      id: 'admin-1',
    };
    const packages = [
      {
        id: 'pkg-auto',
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

    const processAutoDelivery = jest.fn().mockResolvedValue(new Set(['pkg-auto']));
    const getGlobalValues = jest.fn().mockResolvedValue({ exchange: 7100 });
    const getUniqueRecipientUsers = jest
      .fn()
      .mockReturnValue([packages[1].user]);
    const notifyRegularInDepositByEmail = jest.fn().mockResolvedValue(undefined);
    const notifyRegularInDepositByWhatsapp = jest
      .fn()
      .mockResolvedValue(undefined);
    const notifyAutoDeliveredByEmail = jest.fn().mockResolvedValue(undefined);
    const notifyAutoDeliveredByWhatsapp = jest
      .fn()
      .mockResolvedValue(undefined);
    const notifyByEmail = jest.fn().mockResolvedValue(undefined);
    const notifyByWhatsapp = jest.fn().mockResolvedValue(undefined);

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
    Object.defineProperty(service, 'notifyByEmail', {
      value: notifyByEmail,
    });
    Object.defineProperty(service, 'notifyByWhatsapp', {
      value: notifyByWhatsapp,
    });

    Reflect.get(service, 'handleInDepositStateAsync').call(service, packages, actor);
    await flushAsyncWork();
    await flushAsyncWork();

    expect(notifyRegularInDepositByEmail).toHaveBeenCalledWith(
      [packages[1]],
      7100,
      actor,
    );
    expect(notifyRegularInDepositByWhatsapp).toHaveBeenCalledWith(
      [packages[1].user],
      actor,
    );
    expect(notifyAutoDeliveredByEmail).toHaveBeenCalledWith(
      [packages[0]],
      actor,
    );
    expect(notifyAutoDeliveredByWhatsapp).toHaveBeenCalledWith(
      [packages[0]],
      actor,
    );
    expect(notifyByEmail).not.toHaveBeenCalled();
    expect(notifyByWhatsapp).not.toHaveBeenCalled();
  });

  it('keeps the existing regular notification flow when no package is auto-delivered', async () => {
    const { service } = createService();

    const actor = { id: 'admin-1' };
    const packages = [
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

    const processAutoDelivery = jest.fn().mockResolvedValue(new Set());
    const getGlobalValues = jest.fn().mockResolvedValue({ exchange: 7100 });
    const getUniqueRecipientUsers = jest
      .fn()
      .mockReturnValue([packages[0].user]);
    const notifyRegularInDepositByEmail = jest.fn().mockResolvedValue(undefined);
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

    Reflect.get(service, 'handleInDepositStateAsync').call(service, packages, actor);
    await flushAsyncWork();
    await flushAsyncWork();

    expect(notifyRegularInDepositByEmail).toHaveBeenCalledWith(
      packages,
      7100,
      actor,
    );
    expect(notifyRegularInDepositByWhatsapp).toHaveBeenCalledWith(
      [packages[0].user],
      actor,
    );
    expect(notifyAutoDeliveredByEmail).not.toHaveBeenCalled();
    expect(notifyAutoDeliveredByWhatsapp).not.toHaveBeenCalled();
  });
});
