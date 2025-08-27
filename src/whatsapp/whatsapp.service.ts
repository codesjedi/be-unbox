import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, map, Observable, of } from 'rxjs';

import { User } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';

import {
  WhatsappTemplateComponent,
  SendTemplateOptions,
  templateLanguage,
} from './types/SendTemplateOptions';

@Injectable()
export class WhatsappService {
  constructor(
    private http: HttpService,
    private prisma: PrismaService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  public sendInDepositTemplate(
    recipient: User,
    phoneNumber: string,
    packagesCount: number,
    normalAmount: number,
    discountAmount: number,
  ): Observable<any> {
    const amountToEs = (amount: number) => amount.toLocaleString('es-ES', {});
    const recipientName = recipient.fullName;

    const components: WhatsappTemplateComponent[] = [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: recipientName },
          { type: 'text', text: packagesCount.toString() },
          { type: 'text', text: amountToEs(normalAmount) },
          { type: 'text', text: amountToEs(discountAmount) },
        ],
      },
    ];

    return this.sendTemplateMessage({
      phoneNumber,
      templateName: 'pkgs_asuncion',
      components,
    });
  }

  private sendTemplateMessage(options: SendTemplateOptions): Observable<any> {
    const { phoneNumber, templateName, components } = options;

    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${whatsapp.accessToken}`,
    };

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'template',
      template: {
        name: templateName,
        language: { code: templateLanguage[templateName] },
        components: components,
      },
    };

    return this.http.post(url, payload, { headers }).pipe(
      map((response) => response.data),
      catchError((error) => {
        Logger.error('Failed to send WhatsApp message');
        return of(error);
      }),
    );
  }
}
