import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, lastValueFrom, map, of, tap } from 'rxjs';

import { User } from '@prisma/client';
import { WhatsappRepository } from './whatsapp.repository';

import {
  WhatsappTemplateComponent,
  SendTemplateOptions,
  templateLanguage,
} from './types/SendTemplateOptions';
import { WhatsappMessageListDto } from './types/WhatsappMessagesList.dto';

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
      templateName: 'pkgs_asuncion',
      components,
      sentBy,
    });
  }

  private async sendTemplateMessage(options: SendTemplateOptions) {
    const { phoneNumber, templateName, components, sentBy } = options;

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

    const message = await this.whatsappRepository.createMessage(
      {
        templateName,
        recipientNumber: phoneNumber,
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
          return of(error);
        }),
      ),
    );
  }
}
