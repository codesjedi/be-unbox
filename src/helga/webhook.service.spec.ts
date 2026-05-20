import { Test } from '@nestjs/testing';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { PrismaService } from '@db/prisma/prisma.service';

import { WebhookService } from './webhook.service';
import { WebhookRequest } from './types/webhook-request.type';
import { PackageStates } from '@prisma/client';
import { HelgaImageSyncService } from './helga-image-sync.service';
import { HelgaWebhookAuditService } from './helga-webhook-audit.service';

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
        userId: 'user-1',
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
    sendMail: jest.fn().mockResolvedValue(true),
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

function createMockAuditService() {
  return {
    start: jest.fn().mockResolvedValue({ id: 'audit-1' }),
    complete: jest.fn().mockResolvedValue(undefined),
    fail: jest.fn().mockResolvedValue(undefined),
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
  let auditService: ReturnType<typeof createMockAuditService>;

  beforeEach(async () => {
    prisma = createMockPrisma();
    mailService = createMockMailService();
    settingsService = createMockSettingsService();
    imageSyncService = createMockImageSyncService();
    auditService = createMockAuditService();

    const moduleRef = await Test.createTestingModule({
      providers: [
        WebhookService,
        { provide: MailService, useValue: mailService },
        { provide: SettingsService, useValue: settingsService },
        { provide: PrismaService, useValue: prisma },
        { provide: HelgaImageSyncService, useValue: imageSyncService },
        { provide: HelgaWebhookAuditService, useValue: auditService },
      ],
    }).compile();

    service = moduleRef.get(WebhookService);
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

    it('should not fall back to cliente.codigo when codigo_cliente is not resolvable', async () => {
      const payload = buildPayload({
        codigo_cliente: 'UB CAROL HASENGRUBER',
        cliente: {
          codigo: 'UB27779',
          username: 'IFSPLUS',
        },
      });

      await service.handleWebhook(payload);

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('should handle undefined codigo_cliente', async () => {
      await service.handleWebhook(
        buildPayload({ codigo_cliente: undefined }),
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

  describe('webhook audit', () => {
    it('should persist incoming payload and request metadata before processing', async () => {
      const payload = buildPayload({ codigo_cliente: 'UB52389' });
      const requestInfo = {
        ip: '127.0.0.1',
        userAgent: 'jest-agent',
        xForwardedFor: '10.0.0.1',
        contentType: 'application/json',
      };

      await service.handleWebhook(payload, requestInfo);

      expect(auditService.start).toHaveBeenCalledWith({
        payload,
        requestInfo,
        tracking: 'gf5193181019676',
        rawClientCode: 'UB52389',
        normalizedUbCode: 'UB52389',
        normalizedUbCodeSource: 'CODIGO_CLIENTE',
      });
    });

    it('should mark the audit as linked when an active user is resolved', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'LINKED',
          notificationStatus: 'SENT',
          packageId: 'pkg-1',
          packageCustomerId: 'user-1',
          resolvedUserId: 'user-1',
        }),
      );
    });

    it('should mark the audit as code_not_resolved when codigo_cliente has no UB', async () => {
      prisma.package.upsert.mockResolvedValue({
        id: 'pkg-1',
        trackingId: 'TRACK-1',
        userId: null,
        provider: { id: 'prov-1', name: 'MIAMI AEREO' },
      });

      await service.handleWebhook(buildPayload({ codigo_cliente: 'SIN CODIGO' }));

      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'NOT_LINKED_CODE_NOT_RESOLVED',
          notificationStatus: 'SKIPPED_USER_NOT_LINKED',
          packageId: 'pkg-1',
          packageCustomerId: null,
          resolvedUserId: null,
        }),
      );
    });

    it('should audit as not_linked_code_not_resolved when codigo_cliente is not resolvable', async () => {
      prisma.package.upsert.mockResolvedValue({
        id: 'pkg-1',
        trackingId: 'TRACK-1',
        userId: null,
        provider: { id: 'prov-1', name: 'MIAMI AEREO' },
      });

      const payload = buildPayload({
        codigo_cliente: 'UB CAROL HASENGRUBER',
        cliente: {
          codigo: 'UB27779',
          username: 'IFSPLUS',
        },
      });

      await service.handleWebhook(payload);

      expect(auditService.start).toHaveBeenCalledWith(
        expect.objectContaining({
          rawClientCode: 'UB CAROL HASENGRUBER',
          normalizedUbCode: null,
          normalizedUbCodeSource: null,
        }),
      );
      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'NOT_LINKED_CODE_NOT_RESOLVED',
          notificationStatus: 'SKIPPED_USER_NOT_LINKED',
          resolvedUserId: null,
        }),
      );
    });

    it('should not resolve user when codigo_cliente is a tracking number', async () => {
      prisma.package.upsert.mockResolvedValue({
        id: 'pkg-1',
        trackingId: 'GFUS01050492612609',
        userId: null,
        provider: { id: 'prov-1', name: 'MIAMI AEREO' },
      });

      await service.handleWebhook(
        buildPayload({
          codigo_cliente: 'GFUS01050492612609',
          cliente: { codigo: 'UB27779', username: 'IFSPLUS' },
        }),
      );

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'NOT_LINKED_CODE_NOT_RESOLVED',
        }),
      );
    });

    it('should mark the audit as user_not_found when UB is valid but no user matches', async () => {
      prisma.package.upsert.mockResolvedValue({
        id: 'pkg-1',
        trackingId: 'TRACK-1',
        userId: null,
        provider: { id: 'prov-1', name: 'MIAMI AEREO' },
      });

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB99999' }));

      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'NOT_LINKED_USER_NOT_FOUND',
          notificationStatus: 'SKIPPED_USER_NOT_LINKED',
          packageId: 'pkg-1',
          packageCustomerId: null,
          resolvedUserId: null,
        }),
      );
    });

    it('should mark the audit as linked_inactive_user when the user is inactive', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...ACTIVE_USER, active: false });

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'LINKED_INACTIVE_USER',
          notificationStatus: 'SKIPPED_INACTIVE_USER',
          packageId: 'pkg-1',
          packageCustomerId: 'user-1',
          resolvedUserId: 'user-1',
        }),
      );
    });

    it('should mark the audit as failed when package processing fails', async () => {
      prisma.package.upsert.mockRejectedValue(new Error('database unavailable'));

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(auditService.fail).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          errorMessage: 'database unavailable',
        }),
      );
    });

    it('should mark the audit as failed when settings lookup fails before package upsert', async () => {
      settingsService.getExchange.mockRejectedValue(
        new Error('settings unavailable'),
      );

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(auditService.fail).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          errorMessage: 'settings unavailable',
        }),
      );
    });

    it('should not mark notification as sent when the mail service returns false', async () => {
      prisma.user.findUnique.mockResolvedValue(ACTIVE_USER);
      mailService.sendMail.mockResolvedValue(false);

      await service.handleWebhook(buildPayload({ codigo_cliente: 'UB52389' }));

      expect(auditService.complete).toHaveBeenCalledWith(
        'audit-1',
        expect.objectContaining({
          relationshipStatus: 'LINKED',
          notificationStatus: 'FAILED',
          packageId: 'pkg-1',
          packageCustomerId: 'user-1',
          resolvedUserId: 'user-1',
        }),
      );
    });
  });
});
