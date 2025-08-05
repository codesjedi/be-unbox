import { Injectable, Logger } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import { PackageStates, Prisma } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { formatAsCurrency } from '@common/utils/format-currency';

@Injectable()
export class WebhookService {
  constructor(
    private mailService: MailService,
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  private async getDefaultStore() {
    return this.prisma.store.findFirst();
  }

  private async getUserByUBCode(code: string) {
    return this.prisma.user.findFirst({
      where: {
        code: code,
      },
    });
  }

  async handleWebhook(data: WebhookRequest) {
    const minWeight = 0.1;

    if (data.codigo_cliente)
      data.codigo_cliente = data.codigo_cliente
        .toUpperCase()
        .trim()
        .replace(/[ ]/g, '');

    const user = await this.getUserByUBCode(data.codigo_cliente);
    const store = await this.getDefaultStore();
    const exchange = Number((await this.settingsService.getExchange()).value);

    const weight =
      Number(data.peso) >= minWeight ? Number(data.peso) : minWeight;

    const newPackage: Prisma.PackageCreateInput = {
      weight,
      trackingId: data.tracking,
      description: data.descripcion,
      store: {
        connect: {
          id: store.id,
        },
      },
      status: PackageStates.IN_PROVIDER,
      lastStatusChange: new Date(),
      exchange,
    };

    if (user) newPackage.user = { connect: { id: user.id } };
    console.log(
      'Received package',
      newPackage.trackingId,
      '-',
      newPackage.description,
    );

    try {
      const exists = await this.prisma.package.findUnique({
        where: { trackingId: newPackage.trackingId },
      });

      const pkg = await this.prisma.package.upsert({
        where: { trackingId: data.tracking },
        update: newPackage,
        create: newPackage,
      });

      if (exists) {
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: Package notification already sent`,
        );
        return {
          status: 200,
          message: 'Packages created successfully',
        };
      }

      if (!user) {
        Logger.warn(
          `Email not sent for package ${pkg.trackingId}: User is not linked`,
        );
        return {
          status: 200,
          message: 'Packages created successfully',
        };
      }

      const discountFee = Number(
        (await this.settingsService.getStandardFee()).value,
      );
      const normalFee = Number(
        (await this.settingsService.getExtraFee()).value,
      );

      const normalPrice = pkg.weight * normalFee;
      const discountPrice = pkg.weight * discountFee;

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

      this.mailService.sendMail(
        user.email,
        'Su paquete ha llegado a Miami',
        'package-received',
        mailPayload,
        pkg,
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
}
