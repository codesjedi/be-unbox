const axiosPost = jest.fn();

const prismaMock = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
  },
  package: {
    findMany: jest.fn(),
  },
  packageUserNotification: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  whatsappMessage: {
    create: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    post: axiosPost,
  },
}));

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => prismaMock),
  PackageStates: {
    IN_DEPOSIT: 'IN_DEPOSIT',
  },
  NotificationType: {
    WHATSAPP: 'WHATSAPP',
  },
}));

describe('long-deposit-notification cron', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    jest.useFakeTimers();

    process.env.SYSTEM_USER_ID = 'system-user';
    process.env.WHATSAPP_API_URL = 'https://graph.example.com';
    process.env.WHATSAPP_NUMBER_ID = 'number-id';
    process.env.WHATSAPP_ACCESS_TOKEN = 'token';

    prismaMock.user.findUnique.mockResolvedValue({ id: 'system-user' });
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        fullName: 'Octavio Alfonso',
        countryCode: '595',
        phone: '981123456',
      },
    ]);
    prismaMock.packageUserNotification.findMany.mockResolvedValue([]);
    prismaMock.whatsappMessage.create.mockResolvedValue({ id: 'message-1' });
    prismaMock.whatsappMessage.update.mockResolvedValue({});
    prismaMock.packageUserNotification.create.mockResolvedValue({});
    axiosPost.mockResolvedValue({
      data: {
        messages: [{ id: 'wamid-1' }],
      },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not notify when the package has been in deposit for less than 15 full days', async () => {
    jest.setSystemTime(new Date('2026-03-16T00:01:00'));

    prismaMock.package.findMany
      .mockResolvedValueOnce([
        {
          id: 'pkg-1',
          userId: 'user-1',
          statusChanges: [{ date: new Date('2026-03-01T23:59:00') }],
        },
      ])
      .mockResolvedValueOnce([
        {
          weight: 1,
          exchange: 1,
          additionalCosts: [],
          statusChanges: [{ date: new Date('2026-03-01T23:59:00') }],
          provider: {
            id: 'provider-1',
            normalFee: 100,
            extraFee: 150,
          },
          user: {
            feeType: 'STANDARD',
            fees: [],
          },
        },
      ]);

    const { notifyLongDepositPackages } = await import(
      './long-deposit-notification.cron'
    );

    await notifyLongDepositPackages();

    expect(axiosPost).not.toHaveBeenCalled();
  });

  it('does not notify when the package has exactly 15 days in deposit', async () => {
    jest.setSystemTime(new Date('2026-03-16T12:00:00.000Z'));

    prismaMock.package.findMany
      .mockResolvedValueOnce([
        {
          id: 'pkg-1',
          userId: 'user-1',
          statusChanges: [{ date: new Date('2026-03-01T12:00:00.000Z') }],
        },
      ])
      .mockResolvedValueOnce([
        {
          weight: 1,
          exchange: 1,
          additionalCosts: [],
          statusChanges: [{ date: new Date('2026-03-01T12:00:00.000Z') }],
          provider: {
            id: 'provider-1',
            normalFee: 100,
            extraFee: 150,
          },
          user: {
            feeType: 'STANDARD',
            fees: [],
          },
        },
      ]);

    const { notifyLongDepositPackages } = await import(
      './long-deposit-notification.cron'
    );

    await notifyLongDepositPackages();

    expect(axiosPost).not.toHaveBeenCalled();
  });

  it('notifies when the package has exceeded 15 full days in deposit', async () => {
    jest.setSystemTime(new Date('2026-03-17T12:00:01.000Z'));

    prismaMock.package.findMany
      .mockResolvedValueOnce([
        {
          id: 'pkg-1',
          userId: 'user-1',
          statusChanges: [{ date: new Date('2026-03-01T12:00:00.000Z') }],
        },
      ])
      .mockResolvedValueOnce([
        {
          weight: 1,
          exchange: 1,
          additionalCosts: [],
          statusChanges: [{ date: new Date('2026-03-01T12:00:00.000Z') }],
          provider: {
            id: 'provider-1',
            normalFee: 100,
            extraFee: 150,
          },
          user: {
            feeType: 'STANDARD',
            fees: [],
          },
        },
      ]);

    const { notifyLongDepositPackages } = await import(
      './long-deposit-notification.cron'
    );

    await notifyLongDepositPackages();

    expect(axiosPost).toHaveBeenCalledTimes(1);
  });
});
