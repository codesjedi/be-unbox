import { Injectable, Logger } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import {
  EmailFlowType,
  EmailTriggerSource,
  HelgaWebhookAuditNotificationStatus,
  HelgaWebhookAuditRelationshipStatus,
  HelgaWebhookAuditUbCodeSource,
  PackageStates,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { endOfDay, startOfDay } from 'date-fns';
import { HelgaImageSyncService } from './helga-image-sync.service';
import { registerPackageStatusChanges } from 'src/packages/utils/package-status-history.util';
import { normalizeUbCode } from './utils/normalize-ub-code.util';
import {
  HelgaWebhookAuditService,
  HelgaWebhookRequestInfo,
} from './helga-webhook-audit.service';

@Injectable()
export class WebhookService {
  constructor(
    private mailService: MailService,
    private settingsService: SettingsService,
    private prisma: PrismaService,
    private helgaImageSyncService: HelgaImageSyncService,
    private helgaWebhookAuditService: HelgaWebhookAuditService,
  ) {}

  async handleWebhook(
    data: WebhookRequest,
    requestInfo?: HelgaWebhookRequestInfo,
  ) {
    const minWeight = 0.1;
    const rawClientCode = String(data.codigo_cliente || '').trim();
    const ubResolution = this.resolveUbCode(data);
    const normalizedCode = ubResolution.normalizedUbCode;
    const auditId = await this.startAudit(
      data,
      requestInfo,
      rawClientCode,
      normalizedCode,
      ubResolution.normalizedUbCodeSource,
    );
    try {
      const { exchange } = await this.getGlobalValues();
      const user = normalizedCode
        ? await this.getUserByUBCode(normalizedCode)
        : null;
      const store = await this.getDefaultStore();

      const weight = +data.peso >= minWeight ? Number(data.peso) : minWeight;

      const newPackage: Prisma.PackageCreateInput = {
        weight,
        trackingId: data.tracking,
        description: data.descripcion,
        lastStatusChange: new Date(),
        status: PackageStates.IN_PROVIDER,
        store: { connect: { id: store.id } },
        exchange,
        provider: {
          connect: { id: '49a06118-6607-4021-a876-d059181ab39c' },
          // connect: { id: '82b5330a-8450-4ef7-a01c-93b40f748fbc' }, // Local id (dev)
        },
      };

      if (user) newPackage.user = { connect: { id: user.id } };

      const exists = await this.prisma.package.findUnique({
        where: { trackingId: newPackage.trackingId },
        select: { id: true, status: true },
      });

      const pkg = await this.prisma.package.upsert({
        where: { trackingId: data.tracking },
        include: {
          provider: true,
        },
        update: newPackage,
        create: newPackage,
      });

      const apiResponse = {
        status: 200,
        message: 'Packages created successfully',
      };

      const systemUserId = process.env.SYSTEM_USER_ID;
      if (
        exists &&
        exists.status !== PackageStates.IN_PROVIDER &&
        systemUserId
      ) {
        await registerPackageStatusChanges(
          this.prisma,
          [{ id: exists.id, status: exists.status }],
          PackageStates.IN_PROVIDER,
          systemUserId,
        );
      }

      if (exists) {
        this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
        await this.completeAudit(auditId, {
          relationshipStatus: this.getRelationshipStatus(normalizedCode, user),
          notificationStatus:
            HelgaWebhookAuditNotificationStatus.SKIPPED_EXISTING_PACKAGE,
          packageId: pkg.id,
          packageCustomerId: pkg.userId || null,
          resolvedUserId: user?.id || null,
        });
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: Package notification already sent`,
        );
        return apiResponse;
      }

      if (!user) {
        this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
        await this.completeAudit(auditId, {
          relationshipStatus: this.getRelationshipStatus(normalizedCode, user),
          notificationStatus:
            HelgaWebhookAuditNotificationStatus.SKIPPED_USER_NOT_LINKED,
          packageId: pkg.id,
          packageCustomerId: pkg.userId || null,
          resolvedUserId: null,
        });
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User is not linked`,
        );
        return apiResponse;
      }

      if (!user.active) {
        this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
        await this.completeAudit(auditId, {
          relationshipStatus: this.getRelationshipStatus(normalizedCode, user),
          notificationStatus:
            HelgaWebhookAuditNotificationStatus.SKIPPED_INACTIVE_USER,
          packageId: pkg.id,
          packageCustomerId: pkg.userId || null,
          resolvedUserId: user.id,
        });
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User ${user.id} is inactive`,
        );
        return apiResponse;
      }

      const emailSent = await this.mailService.sendMail(
        user.email,
        'received-package',
        user,
        {
          userId: user.id,
          packageId: pkg.id,
          flowType: EmailFlowType.RECEIVED_PACKAGE,
          triggerSource: EmailTriggerSource.WEBHOOK,
        },
      );
      this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
      await this.completeAudit(auditId, {
        relationshipStatus: this.getRelationshipStatus(normalizedCode, user),
        notificationStatus: emailSent
          ? HelgaWebhookAuditNotificationStatus.SENT
          : HelgaWebhookAuditNotificationStatus.FAILED,
        packageId: pkg.id,
        packageCustomerId: pkg.userId || null,
        resolvedUserId: user.id,
      });

      return {
        status: 200,
        message: 'Packages created successfully',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.failAudit(auditId, message);
      Logger.error(message);
    }
  }

  private async getDefaultStore() {
    return this.prisma.store.findFirst();
  }

  private async getUserByUBCode(code: string) {
    return this.prisma.user.findUnique({
      where: { code },
      include: {
        fees: {
          where: {
            valid: true,
            validFrom: { lte: endOfDay(new Date()) },
            validTo: { gte: startOfDay(new Date()) },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
    });
  }

  async getGlobalValues() {
    const exchange = Number((await this.settingsService.getExchange()).value);
    const normalFee = Number((await this.settingsService.getExtraFee()).value);
    const discountFee = Number(
      (await this.settingsService.getStandardFee()).value,
    );

    return { exchange, normalFee, discountFee };
  }

  private syncImagesInBackground(
    packageId: string,
    trackingId: string,
    payload: WebhookRequest,
  ) {
    (async () => {
      try {
        await this.helgaImageSyncService.syncPackageImages({
          packageId,
          tracking: trackingId,
          webhookPayload: payload,
        });
      } catch (error) {
        Logger.warn(
          `Image sync failed for package ${trackingId}: ${error.message}`,
          'WebhookService',
        );
      }
    })();
  }

  private async startAudit(
    data: WebhookRequest,
    requestInfo: HelgaWebhookRequestInfo | undefined,
    rawClientCode: string,
    normalizedUbCode: string | null,
    normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource | null,
  ) {
    try {
      const audit = await this.helgaWebhookAuditService.start({
        payload: data,
        requestInfo,
        tracking: data.tracking,
        rawClientCode,
        normalizedUbCode,
        normalizedUbCodeSource,
      });
      Logger.log(
        `[HELGA_WEBHOOK] auditId=${audit.id} tracking=${data.tracking || 'unknown'}`,
      );
      return audit.id;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Logger.warn(`Helga webhook audit start failed: ${message}`);
      return null;
    }
  }

  private async completeAudit(
    auditId: string | null,
    input: {
      relationshipStatus: HelgaWebhookAuditRelationshipStatus;
      notificationStatus: HelgaWebhookAuditNotificationStatus;
      packageId: string;
      packageCustomerId: string | null;
      resolvedUserId: string | null;
    },
  ) {
    if (!auditId) return;

    try {
      await this.helgaWebhookAuditService.complete(auditId, input);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Logger.warn(`Helga webhook audit completion failed: ${message}`);
    }
  }

  private async failAudit(auditId: string | null, errorMessage: string) {
    if (!auditId) return;

    try {
      await this.helgaWebhookAuditService.fail(auditId, { errorMessage });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Logger.warn(`Helga webhook audit failure update failed: ${message}`);
    }
  }

  private getRelationshipStatus(
    normalizedCode: string | null,
    user: { active: boolean } | null,
  ) {
    if (!normalizedCode) {
      return HelgaWebhookAuditRelationshipStatus.NOT_LINKED_CODE_NOT_RESOLVED;
    }

    if (!user) {
      return HelgaWebhookAuditRelationshipStatus.NOT_LINKED_USER_NOT_FOUND;
    }

    if (!user.active) {
      return HelgaWebhookAuditRelationshipStatus.LINKED_INACTIVE_USER;
    }

    return HelgaWebhookAuditRelationshipStatus.LINKED;
  }

  private resolveUbCode(data: WebhookRequest): {
    normalizedUbCode: string | null;
    normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource | null;
  } {
    const codigoClienteCode = normalizeUbCode(data.codigo_cliente ?? '');
    if (codigoClienteCode) {
      return {
        normalizedUbCode: codigoClienteCode,
        normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource.CODIGO_CLIENTE,
      };
    }

    const clienteCode = normalizeUbCode(data.cliente?.codigo ?? '');
    if (clienteCode) {
      return {
        normalizedUbCode: clienteCode,
        normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource.CLIENTE_CODIGO,
      };
    }

    return {
      normalizedUbCode: null,
      normalizedUbCodeSource: null,
    };
  }
}
