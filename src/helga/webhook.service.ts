import { Injectable } from '@nestjs/common';
import { WebhookRequest } from './types/webhook-request.type';

import { PackageStates, Setting, User } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class WebhookService {
  constructor(private prisma: PrismaService) {}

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

  private async getCurrentExchange() {
    return this.prisma.globalSetting.findFirst({
      where: { key: Setting.EXCHANGE },
    });
  }

  private async getFee(user?: User) {
    const defaultFee = await this.prisma.globalSetting.findFirst({
      where: { key: Setting.STANDARD_FEE_CARD },
    });

    if (!user) return Number(defaultFee.value);

    const fee = await this.prisma.userFee.findFirst({
      where: {
        userId: user?.id,
        valid: true,
        validFrom: { lte: new Date() },
        validTo: { gte: new Date() },
      },
    });

    if (!fee) return Number(defaultFee.value);
    return fee.extraFee;
  }

  private calculateAmount(weight: number, fee: number) {
    return weight * fee;
  }

  async handleWebhook(data: WebhookRequest) {
    const user = await this.getUserByUBCode(data.codigo_cliente);

    const fee = await this.getFee(user);
    const store = await this.getDefaultStore();
    const exchange = await this.getCurrentExchange();

    const newPackage: any = {
      fee: fee,
      weight: Number(data.peso),
      exchange: Number(exchange.value),
      amount: this.calculateAmount(Number(data.peso), fee),
      trackingId: data.tracking,
      description: data.descripcion,
      store: {
        connect: {
          id: store.id,
        },
      },
      status: PackageStates.IN_PROVIDER,
    };

    if (user)
      newPackage.user = {
        connect: {
          id: user.id,
        },
      };

    this.prisma.package
      .upsert({
        where: { trackingId: data.tracking },
        update: newPackage,
        create: newPackage,
      })
      .then((_) =>
        console.log('NEW PACKAGE', {
          helga: data,
          newPackage,
        }),
      )
      .catch((error) => {
        console.log('ERROR CREATING PACKAGE', error);
      });

    return {
      status: 200,
      message: 'Packages created successfully',
    };
  }
}
