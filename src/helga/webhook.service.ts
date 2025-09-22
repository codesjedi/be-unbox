import { Injectable, Logger } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import { PackageStates, Prisma } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { formatAsCurrency } from '@common/utils/format-currency';
import { endOfDay, startOfDay } from 'date-fns';

import { calculatePackagePrice } from '@common/utils/calculate-package-price';

@Injectable()
export class WebhookService {
  constructor(
    private mailService: MailService,
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  async handleWebhook(data: WebhookRequest) {
    const minWeight = 0.1;
    const { exchange, normalFee, discountFee } = await this.getGlobalValues();

    if (data.codigo_cliente)
      data.codigo_cliente = data.codigo_cliente
        .toUpperCase()
        .trim()
        .replace(/[ ]/g, '');

    const user = await this.getUserByUBCode(data.codigo_cliente);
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
    };

    if (user) newPackage.user = { connect: { id: user.id } };

    try {
      const exists = await this.prisma.package.findUnique({
        where: { trackingId: newPackage.trackingId },
      });

      const pkg = await this.prisma.package.upsert({
        where: { trackingId: data.tracking },
        update: newPackage,
        create: newPackage,
      });

      const apiResponse = {
        status: 200,
        message: 'Packages created successfully',
      };

      if (exists) {
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: Package notification already sent`,
        );
        return apiResponse;
      }

      if (!user) {
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User is not linked`,
        );
        return apiResponse;
      }

      const { normalPrice, discountPrice } = calculatePackagePrice(
        pkg,
        normalFee,
        discountFee,
        user,
      );

      const mailPayload = {
        title: 'Su paquete ha llegado a Miami',
        subtitle:
          'Su paquete ya se encuentra en nuestra casilla en Miami y pronto será enviado a Asunción.',
        trackingId: pkg.trackingId,
        customer: `${user.code} - ${user.name} ${user.lastName}`,
        description: pkg.description,
        weight: `${pkg.weight} kg`,
        normalPrice: `${formatAsCurrency(normalPrice, 'USD')} - ${formatAsCurrency(normalPrice * exchange)}`,
        discountPrice: `${formatAsCurrency(discountPrice, 'USD')} - ${formatAsCurrency(discountPrice * exchange)}`,
      };

      this.mailService.sendTemplatedMail(
        user.email,
        'Su paquete ha llegado a Miami',
        'package-received',
        mailPayload,
        user,
      );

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
    return this.prisma.user.findFirst({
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
}
