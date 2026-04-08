import { WebhookService } from './webhook.service';
import { WebhookRequest } from './types/webhook-request.type';
import { PackageStates } from '@prisma/client';

function createMockPrisma() {
  return {
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
    store: {
      findFirst: jest.fn().mockResolvedValue({ id: 'store-1' }),
    },
    package: {
      findUnique: jest.fn().mockResolvedValue(null),
      upsert: jest.fn().mockResolvedValue({
        id: 'pkg-1',
        trackingId: 'TRACK-1',
        provider: { id: 'prov-1', name: 'MIAMI AEREO' },
      }),
    },
    setting: {
      findUnique: jest.fn(),
    },
  };
}

function createMockMailService() {
  return {
    sendMail: jest.fn(),
  };
}

function createMockSettingsService() {
  return {
    getExchange: jest.fn().mockResolvedValue({ value: '7850' }),
    getExtraFee: jest.fn().mockResolvedValue({ value: '10' }),
    getStandardFee: jest.fn().mockResolvedValue({ value: '8' }),
  };
}

function createMockImageSyncService() {
  return {
    syncPackageImages: jest.fn().mockResolvedValue(undefined),
  };
}

function buildPayload(overrides: Partial<WebhookRequest> = {}): WebhookRequest {
  return {
    tracking: 'gf5193181019676',
    codigo_cliente: 'UB42806',
    descripcion: 'ACCESORIOS',
    peso: '0.3',
    ...overrides,
  };
}

const ACTIVE_USER = {
  id: 'user-1',
  code: 'UB52389',
  email: 'test@example.com',
  active: true,
  fees: [],
};

describe('WebhookService', () => {
  let service: WebhookService;
  let prisma: ReturnType<typeof createMockPrisma>;
  let mailService: ReturnType<typeof createMockMailService>;
  let settingsService: ReturnType<typeof createMockSettingsService>;
  let imageSyncService: ReturnType<typeof createMockImageSyncService>;

  beforeEach(() => {
    prisma = createMockPrisma();
    mailService = createMockMailService();
    settingsService = createMockSettingsService();
    imageSyncService = createMockImageSyncService();

    service = new WebhookService(
      mailService as never,
      settingsService as never,
      prisma as never,
      imageSyncService as never,
    );
  });

  describe('codigo_cliente normalization', () => {
    it('should find user with clean UB code', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { code: 'UB52389' } }),
      );
    });

    it('should extract UB code from "NAME UBXXXXX" format', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(
        buildPayload({ codigo_cliente: 'SEBASTIAN VELAZQUEZ UB52389' }),
      );

      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { code: 'UB52389' } }),
      );
    });

    it('should extract UB code from smashed name format', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(
        buildPayload({ codigo_cliente: 'HUGOGONZALEZ UB38433' }),
      );

      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { code: 'UB38433' } }),
      );
    });

    it('should not call findUnique when codigo_cliente has no UB code', async () => {
      await service.handleWebhook(
        buildPayload({ codigo_cliente: 'SIN CODIGO' }),
      );

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('should handle undefined codigo_cliente', async () => {
      await service.handleWebhook(
        buildPayload({ codigo_cliente: undefined as unknown as string }),
      );

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('package creation', () => {
    it('should create package with user when user is found', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(prisma.package.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            user: { connect: { id: 'user-1' } },
          }),
        }),
      );
    });

    it('should create package without user when user is not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB99999' }));

      const upsertCall = prisma.package.upsert.mock.calls[0][0];
      expect(upsertCall.create.user).toBeUndefined();
    });

    it('should enforce minimum weight of 0.1', async () => {
      await service.handleWebhook(buildPayload({ peso: '0.01' }));

      expect(prisma.package.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({ weight: 0.1 }),
        }),
      );
    });
  });

  describe('email notifications', () => {
    it('should send email when user is active and package is new', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(mailService.sendMail).toHaveBeenCalledWith(
        'test@example.com',
        'received-package',
        ACTIVE_USER,
        expect.objectContaining({ userId: 'user-1', packageId: 'pkg-1' }),
      );
    });

    it('should not send email when user is inactive', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...ACTIVE_USER, active: false });

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('should not send email when user is not found', async () => {
      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB99999' }));

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });

    it('should not send email when package already exists', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);
      prisma.package.findUnique.mockResolvedValue({
        id: 'pkg-1',
        status: PackageStates.IN_PROVIDER,
      });

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(mailService.sendMail).not.toHaveBeenCalled();
    });
  });
});
