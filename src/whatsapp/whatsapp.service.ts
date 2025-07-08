import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, map, of, tap } from 'rxjs';
import { User } from '@prisma/client';
import { formatAsCurrency } from '@common/utils/format-currency';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class WhatsappService {
  constructor(
    private http: HttpService,
    private prisma: PrismaService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  async sendInDepositTemplate(
    phoneNumber: string,
    user: User,
    packagesCount: number,
    amount: number,
  ) {
    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;

    phoneNumber = '595994633973';

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'template',
      template: {
        namespace: '520fa37f_7106_4005_b13c_036b865aee14',
        name: 'paquetes_disponibles',
        language: { code: 'es' },
        components: [
          {
            type: 'body',
            parameters: [
              {
                type: 'text',
                parameter_name: 'name',
                text: `${user.name} ${user.lastName}`,
              },
              {
                type: 'text',
                parameter_name: 'packages_count',
                text: packagesCount.toString(),
              },
              {
                type: 'text',
                parameter_name: 'amount',
                text: amount.toLocaleString('es-ES', {}),
              },
            ],
          },
        ],
      },
    };

    console.log('Notification data', {
      type: 'WHATSAPP',
      receiver: phoneNumber,
      message: 'Paquete disponible para retirar',
      metadata: JSON.stringify({ packagesCount, amount }),
      user: { connect: { id: user.id } },
      success: true,
    });

    const row = await this.prisma.packageUserNotification.create({
      data: {
        type: 'WHATSAPP',
        receiver: phoneNumber,
        message: 'Paquete disponible para retirar',
        metadata: JSON.stringify({ packagesCount, amount }),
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
          console.log();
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
