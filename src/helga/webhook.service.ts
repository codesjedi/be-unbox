import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import { PackageStates, Prisma, Setting, User } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';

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
    const user = await this.getUserByUBCode(data.codigo_cliente);
    const store = await this.getDefaultStore();

    const newPackage: Prisma.PackageCreateInput = {
      weight: Number(data.peso),
      trackingId: data.tracking,
      description: data.descripcion,
      store: {
        connect: {
          id: store.id,
        },
      },
      status: PackageStates.IN_PROVIDER,
    };

    if (user) newPackage.user = { connect: { id: user.id } };

    try {
      const pkg = await this.prisma.package.upsert({
        where: { trackingId: data.tracking },
        update: newPackage,
        create: newPackage,
      });
      const discountFee = Number(
        (await this.settingsService.getStandardFee()).value,
      );
      const normalFee = Number(
        (await this.settingsService.getExtraFee()).value,
      );
      const exchange = Number((await this.settingsService.getExchange()).value);

      const normalPrice = pkg.weight * normalFee;
      const discountPrice = pkg.weight * discountFee;

      const mailPayload = {
        trackingId: pkg.trackingId,
        customer: `${user.code} - ${user.name} ${user.lastName}`,
        description: pkg.description,
        weight: `${pkg.weight} kg`,
        normalPrice: `${this.formatAsCurrency(normalPrice, 'USD')} - ${this.formatAsCurrency(normalPrice * exchange)}`,
        discountPrice: `${this.formatAsCurrency(discountPrice, 'USD')} - ${this.formatAsCurrency(discountPrice * exchange)}`,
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
      throw new InternalServerErrorException('Package creation failed');
    }
  }

  formatAsCurrency(amount: number, currency: string = 'PYG') {
    if (currency === 'PYG') {
      return new Intl.NumberFormat('es-PY', {
        style: 'currency',
        currency: 'PYG',
        minimumFractionDigits: 0,
      }).format(amount);
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }
}
