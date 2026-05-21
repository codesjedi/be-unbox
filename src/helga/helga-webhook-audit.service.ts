import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import {
  HelgaWebhookAuditNotificationStatus,
  HelgaWebhookAuditProcessingStatus,
  HelgaWebhookAuditRelationshipStatus,
  HelgaWebhookAuditUbCodeSource,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { config } from 'src/config';

import { WebhookRequest } from './types/webhook-request.type';

export interface HelgaWebhookRequestInfo {
  ip?: string | null;
  userAgent?: string | null;
  xForwardedFor?: string | null;
  contentType?: string | null;
}

export interface StartHelgaWebhookAuditInput {
  payload: WebhookRequest;
  requestInfo?: HelgaWebhookRequestInfo;
  tracking: string;
  rawClientCode: string;
  normalizedUbCode: string | null;
  normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource | null;
}

export interface CompleteHelgaWebhookAuditInput {
  relationshipStatus: HelgaWebhookAuditRelationshipStatus;
  notificationStatus: HelgaWebhookAuditNotificationStatus;
  packageId?: string | null;
  packageCustomerId?: string | null;
  resolvedUserId?: string | null;
}

export interface FailHelgaWebhookAuditInput {
  errorMessage: string;
}

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null));
}

function parseRetentionDays(value: string | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 90;
}

@Injectable()
export class HelgaWebhookAuditService implements OnModuleInit, OnModuleDestroy {
  private static readonly cleanupIntervalMs = 24 * 60 * 60 * 1000;
  private readonly logger = new Logger(HelgaWebhookAuditService.name);
  private cleanupTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  onModuleInit() {
    this.runScheduledCleanup();
    this.cleanupTimer = setInterval(() => {
      this.runScheduledCleanup();
    }, HelgaWebhookAuditService.cleanupIntervalMs);
  }

  onModuleDestroy() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
  }

  async start(input: StartHelgaWebhookAuditInput) {
    return this.prisma.helgaWebhookAudit.create({
      data: {
        payload: toJsonValue(input.payload),
        requestIp: input.requestInfo?.ip || null,
        userAgent: input.requestInfo?.userAgent || null,
        xForwardedFor: input.requestInfo?.xForwardedFor || null,
        contentType: input.requestInfo?.contentType || null,
        tracking: input.tracking || null,
        rawClientCode: input.rawClientCode || null,
        normalizedUbCode: input.normalizedUbCode,
        normalizedUbCodeSource: input.normalizedUbCodeSource,
        processingStatus: HelgaWebhookAuditProcessingStatus.RECEIVED,
      },
    });
  }

  async complete(auditId: string, input: CompleteHelgaWebhookAuditInput) {
    return this.prisma.helgaWebhookAudit.update({
      where: { id: auditId },
      data: {
        processingStatus: HelgaWebhookAuditProcessingStatus.PROCESSED,
        relationshipStatus: input.relationshipStatus,
        notificationStatus: input.notificationStatus,
        packageId: input.packageId || null,
        packageCustomerId: input.packageCustomerId || null,
        resolvedUserId: input.resolvedUserId || null,
        processedAt: new Date(),
      },
    });
  }

  async fail(auditId: string, input: FailHelgaWebhookAuditInput) {
    return this.prisma.helgaWebhookAudit.update({
      where: { id: auditId },
      data: {
        processingStatus: HelgaWebhookAuditProcessingStatus.FAILED,
        relationshipStatus: HelgaWebhookAuditRelationshipStatus.ERROR,
        notificationStatus:
          HelgaWebhookAuditNotificationStatus.SKIPPED_PROCESSING_ERROR,
        errorMessage: input.errorMessage,
        processedAt: new Date(),
      },
    });
  }

  async handleCleanup() {
    const result = await this.cleanupExpired();
    if (result.count > 0) {
      this.logger.log(`Deleted ${result.count} expired Helga webhook audit rows.`);
    }
  }

  async cleanupExpired(now = new Date()) {
    const retentionDays = parseRetentionDays(
      this.env.helga.webhookAuditRetentionDays,
    );
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - retentionDays);

    return this.prisma.helgaWebhookAudit.deleteMany({
      where: {
        createdAt: {
          lt: cutoff,
        },
      },
    });
  }

  async findByPackage(packageId: string, trackingId: string | null) {
    const orConditions: Prisma.HelgaWebhookAuditWhereInput[] = [{ packageId }];
    if (trackingId) {
      orConditions.push({ tracking: trackingId });
    }
    return this.prisma.helgaWebhookAudit.findMany({
      where: { OR: orConditions },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  private runScheduledCleanup() {
    void this.handleCleanup().catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Helga webhook audit cleanup failed: ${message}`);
    });
  }
}
