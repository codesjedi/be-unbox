import { ForbiddenException, Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, map, of, tap } from 'rxjs';
import { User } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class WhatsappService {
  constructor(
    private http: HttpService,
    private prisma: PrismaService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  async webhookAuth(mode: string, token: string, challenge: string) {
    const VERIFY_TOKEN = this.env.whatsapp.webhookToken;

    if (mode && token && mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('Webhook verificado correctamente.');
      return challenge;
    } else {
      console.warn('Intento de verificación fallido.');
      throw new ForbiddenException();
    }
  }

  async handleWehbookEvent(body: any, headers: any) {
    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          if (change.field === 'messages') {
            const value = change.value;

            if (value.messages) {
              for (const message of value.messages) {
                console.log('📨 Nuevo mensaje:', message);
              }
            }

            if (value.statuses) {
              for (const status of value.statuses) {
                console.log('📬 Estado del mensaje:', JSON.stringify(status));
              }
            }
          }
        }
      }
    }

    return { message: 'EVENT_RECEIVED' };
  }

  async sendInDepositTemplate(
    phoneNumber: string,
    user: User,
    packagesCount: number,
    normalAmount: number,
    discountAmount: number,
  ) {
    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'template',
      template: {
        name: 'pkgs_asuncion',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              {
                type: 'text',
                text: `${user.name} ${user.lastName}`,
              },
              {
                type: 'text',
                text: packagesCount.toString(),
              },
              {
                type: 'text',
                text: normalAmount.toLocaleString('es-ES', {}),
              },
              {
                type: 'text',
                text: discountAmount.toLocaleString('es-ES', {}),
              },
            ],
          },
        ],
      },
    };

    const row = await this.prisma.packageUserNotification.create({
      data: {
        type: 'WHATSAPP',
        receiver: phoneNumber,
        message: 'Paquete disponible para retirar',
        metadata: JSON.stringify({
          packagesCount,
          normalAmount,
          discountAmount,
        }),
        user: { connect: { id: user.id } },
        success: true,
      },
    });

    return this.http
      .post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${whatsapp.accessToken}`,
        },
      })
      .pipe(
        map((response) => response.data),
        tap((data) => {
          console.log(JSON.stringify(data));
        }),
        catchError((error) => {
          Logger.error(error.response.data);
          this.prisma.packageUserNotification.update({
            where: { id: row.id },
            data: { success: false },
          });
          return of(error);
        }),
      );
  }
}
