import { Test } from '@nestjs/testing';
import {
  HelgaWebhookAuditNotificationStatus,
  HelgaWebhookAuditProcessingStatus,
  HelgaWebhookAuditRelationshipStatus,
  HelgaWebhookAuditUbCodeSource,
} from '@prisma/client';
import { config } from 'src/config';
import { PrismaService } from '@db/prisma/prisma.service';

import { HelgaWebhookAuditService } from './helga-webhook-audit.service';

function createMockPrisma() {
  return {
    helgaWebhookAudit: {
      create: jest.fn().mockResolvedValue({ id: 'audit-1' }),
      update: jest.fn().mockResolvedValue({ id: 'audit-1' }),
      deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
}

describe('HelgaWebhookAuditService', () => {
  let service: HelgaWebhookAuditService;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const moduleRef = await Test.createTestingModule({
      providers: [
        HelgaWebhookAuditService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: config.KEY,
          useValue: {
            helga: {
              webhookAuditRetentionDays: '90',
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(HelgaWebhookAuditService);
  });

  it('creates a received audit row with payload and request metadata', async () => {
    await service.start({
      payload: {
        tracking: 'GF123',
        codigo_cliente: 'UB123',
        descripcion: 'ACCESORIOS',
        peso: '1',
      },
      requestInfo: {
        ip: '127.0.0.1',
        userAgent: 'jest-agent',
        xForwardedFor: '10.0.0.1',
        contentType: 'application/json',
      },
      tracking: 'GF123',
      rawClientCode: 'UB123',
      normalizedUbCode: 'UB123',
      normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource.CODIGO_CLIENTE,
    });

    expect(prisma.helgaWebhookAudit.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        payload: expect.objectContaining({ tracking: 'GF123' }),
        requestIp: '127.0.0.1',
        userAgent: 'jest-agent',
        xForwardedFor: '10.0.0.1',
        contentType: 'application/json',
        tracking: 'GF123',
        rawClientCode: 'UB123',
        normalizedUbCode: 'UB123',
        normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource.CODIGO_CLIENTE,
        processingStatus: HelgaWebhookAuditProcessingStatus.RECEIVED,
      }),
    });
  });

  it('marks an audit as processed with relationship and notification outcome', async () => {
    await service.complete('audit-1', {
      relationshipStatus: HelgaWebhookAuditRelationshipStatus.LINKED,
      notificationStatus: HelgaWebhookAuditNotificationStatus.SENT,
      packageId: 'pkg-1',
      packageCustomerId: 'user-1',
      resolvedUserId: 'user-1',
    });

    expect(prisma.helgaWebhookAudit.update).toHaveBeenCalledWith({
      where: { id: 'audit-1' },
      data: expect.objectContaining({
        processingStatus: HelgaWebhookAuditProcessingStatus.PROCESSED,
        relationshipStatus: HelgaWebhookAuditRelationshipStatus.LINKED,
        notificationStatus: HelgaWebhookAuditNotificationStatus.SENT,
        packageId: 'pkg-1',
        packageCustomerId: 'user-1',
        resolvedUserId: 'user-1',
        processedAt: expect.any(Date),
      }),
    });
  });

  it('marks an audit as failed with error outcome', async () => {
    await service.fail('audit-1', {
      errorMessage: 'database unavailable',
    });

    expect(prisma.helgaWebhookAudit.update).toHaveBeenCalledWith({
      where: { id: 'audit-1' },
      data: expect.objectContaining({
        processingStatus: HelgaWebhookAuditProcessingStatus.FAILED,
        relationshipStatus: HelgaWebhookAuditRelationshipStatus.ERROR,
        notificationStatus:
          HelgaWebhookAuditNotificationStatus.SKIPPED_PROCESSING_ERROR,
        errorMessage: 'database unavailable',
        processedAt: expect.any(Date),
      }),
    });
  });

  it('schedules daily cleanup without registering the global Nest scheduler', () => {
    expect(Reflect.getMetadata('__cronJob', service.handleCleanup)).toBeUndefined();

    jest.useFakeTimers();
    const handleCleanupSpy = jest
      .spyOn(service, 'handleCleanup')
      .mockResolvedValue(undefined);

    service.onModuleInit();

    expect(handleCleanupSpy).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(24 * 60 * 60 * 1000);

    expect(handleCleanupSpy).toHaveBeenCalledTimes(2);

    service.onModuleDestroy();
    handleCleanupSpy.mockRestore();
    jest.useRealTimers();
  });

  it('deletes audit rows older than the configured retention window', async () => {
    await service.cleanupExpired(new Date('2026-05-10T12:00:00.000Z'));

    expect(prisma.helgaWebhookAudit.deleteMany).toHaveBeenCalledWith({
      where: {
        createdAt: {
          lt: new Date('2026-02-09T12:00:00.000Z'),
        },
      },
    });
  });

  describe('findByPackage', () => {
    it('returns audits matching by packageId or tracking, ordered by createdAt desc', async () => {
      const mockAudits = [
        { id: 'audit-2', packageId: 'pkg-1', tracking: 'TRACK-1', createdAt: new Date('2026-05-20') },
        { id: 'audit-1', packageId: null, tracking: 'TRACK-1', createdAt: new Date('2026-05-19') },
      ];
      prisma.helgaWebhookAudit.findMany.mockResolvedValue(mockAudits);

      const result = await service.findByPackage('pkg-1', 'TRACK-1');

      expect(prisma.helgaWebhookAudit.findMany).toHaveBeenCalledWith({
        where: {
          OR: [{ packageId: 'pkg-1' }, { tracking: 'TRACK-1' }],
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      expect(result).toEqual(mockAudits);
    });

    it('returns empty array when no audits exist', async () => {
      prisma.helgaWebhookAudit.findMany.mockResolvedValue([]);

      const result = await service.findByPackage('unknown-id', 'UNKNOWN-TRACK');

      expect(result).toEqual([]);
    });

    it('searches only by packageId when trackingId is null', async () => {
      await service.findByPackage('pkg-1', null);

      expect(prisma.helgaWebhookAudit.findMany).toHaveBeenCalledWith({
        where: { OR: [{ packageId: 'pkg-1' }] },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
    });
  });
});
