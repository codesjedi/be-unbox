import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, lastValueFrom, map, tap, throwError } from 'rxjs';

import { User } from '@prisma/client';
import { WhatsappRepository } from './whatsapp.repository';

import {
  WhatsappTemplateComponent,
  SendTemplateOptions,
  templateLanguage,
} from './types/SendTemplateOptions';
import { WhatsappMessageListDto } from './types/WhatsappMessagesList.dto';
import { normalizeWhatsAppPhone } from './utils/phone-normalizer.util';

@Injectable()
export class WhatsappService {
  constructor(
    private http: HttpService,
    private whatsappRepository: WhatsappRepository,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  getMessages(params: WhatsappMessageListDto) {
    return this.whatsappRepository.findPaginated(params);
  }

  public sendInDepositTemplate(
    recipient: User,
    phoneNumber: string,
    packagesCount: number,
    normalAmount: number,
    discountAmount: number,
    sentBy: User,
  ) {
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
      templateName: 'pkgs_arrived',
      components,
      sentBy,
    });
  }

  public async sendInDepositTemplateWithFallback(
    recipient: User,
    phoneNumber: string,
    packagesCount: number,
    amounts: {
      totalNormalGs: number;
      totalDiscountGs: number;
    },
    sentBy: User,
  ) {
    return this.sendInDepositTemplate(
      recipient,
      phoneNumber,
      packagesCount,
      amounts.totalNormalGs,
      amounts.totalDiscountGs,
      sentBy,
    );
  }

  public sendAutoDeliveryCreatedTemplate(
    recipient: User,
    phoneNumber: string,
    payload: {
      packagesCount: number;
      address: string;
      scheduleDate: string;
      scheduleTimeRange: string;
      totalNormalGs: number;
      totalDiscountGs: number;
    },
    sentBy: User,
  ) {
    const amountToEs = (amount: number) => amount.toLocaleString('es-ES', {});

    const components: WhatsappTemplateComponent[] = [
      {
        type: 'body',
        parameters: [
          { type: 'text', text: recipient.fullName },
          { type: 'text', text: payload.packagesCount.toString() },
          { type: 'text', text: payload.address },
          { type: 'text', text: payload.scheduleDate },
          { type: 'text', text: payload.scheduleTimeRange },
          { type: 'text', text: amountToEs(payload.totalNormalGs) },
          { type: 'text', text: amountToEs(payload.totalDiscountGs) },
        ],
      },
    ];

    return this.sendTemplateMessage({
      phoneNumber,
      templateName: 'pkgs_arrived_auto_delivery',
      components,
      sentBy,
    });
  }

  private async sendTemplateMessage(options: SendTemplateOptions) {
    const { phoneNumber, templateName, components, sentBy } = options;
    const normalizedPhoneNumber = normalizeWhatsAppPhone(phoneNumber);

    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${whatsapp.accessToken}`,
    };

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: normalizedPhoneNumber,
      type: 'template',
      template: {
        name: templateName,
        language: { code: templateLanguage[templateName] },
        components: components,
      },
    };

    const message = await this.whatsappRepository.createMessage(
      {
        templateName,
        recipientNumber: normalizedPhoneNumber,
        components: components as any,
        userId: sentBy.id,
      },
      sentBy,
    );

    return lastValueFrom(
      this.http.post(url, payload, { headers }).pipe(
        map((response) => response.data),
        tap((data) => {
          this.whatsappRepository.updateMessage(message.id, {
            wamid: data.messages[0].id,
            status: 'ACCEPTED',
            initialApiResponse: data,
          });
        }),
        catchError((error) => {
          this.whatsappRepository.updateMessage(message.id, {
            status: 'FAILED',
            initialApiResponse: error.response?.data || error,
          });
          return throwError(() => error);
        }),
      ),
    );
  }
}
