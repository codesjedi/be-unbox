import { Injectable, Logger } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import {
  EmailFlowType,
  EmailTriggerSource,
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

@Injectable()
export class WebhookService {
  constructor(
    private mailService: MailService,
    private settingsService: SettingsService,
    private prisma: PrismaService,
    private helgaImageSyncService: HelgaImageSyncService,
  ) {}

  async handleWebhook(data: WebhookRequest) {
    const minWeight = 0.1;
    const { exchange } = await this.getGlobalValues();

    const normalizedCode = normalizeUbCode(data.codigo_cliente ?? '');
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

    try {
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
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: Package notification already sent`,
        );
        return apiResponse;
      }

      if (!user) {
        this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User is not linked`,
        );
        return apiResponse;
      }

      if (!user.active) {
        this.syncImagesInBackground(pkg.id, pkg.trackingId, data);
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User ${user.id} is inactive`,
        );
        return apiResponse;
      }

      this.mailService.sendMail(user.email, 'received-package', user, {
        userId: user.id,
        packageId: pkg.id,
        flowType: EmailFlowType.RECEIVED_PACKAGE,
        triggerSource: EmailTriggerSource.WEBHOOK,
      });
      this.syncImagesInBackground(pkg.id, pkg.trackingId, data);

      return {
        status: 200,
        message: 'Packages created successfully',
      };
    } catch (error) {
      Logger.error(error.message);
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
}
