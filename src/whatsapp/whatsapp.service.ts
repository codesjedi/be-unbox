import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { catchError, map, of, tap } from 'rxjs';

@Injectable()
export class WhatsappService {
  constructor(
    private http: HttpService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  async testTemplate(phoneNumber: string) {
    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;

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
              { type: 'text', parameter_name: 'name', text: 'Sebastian' },
              { type: 'text', parameter_name: 'packages_count', text: '5' },
              { type: 'text', parameter_name: 'amount', text: '5000' },
            ],
          },
        ],
      },
    };

    return this.http
      .post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${whatsapp.accessToken}`,
        },
      })
      .pipe(
        map((response) => response.data),
        catchError((error) => {
          console.log(error.response.data);
          return of(error);
        }),
      );
  }

  async helloWorld(phoneNumber: string) {
    const { whatsapp } = this.env;
    const url = `${whatsapp.url}/${whatsapp.numberId}/messages`;

    const payload = {
      messaging_product: 'whatsapp',
      to: phoneNumber,
      type: 'template',
      template: {
        name: 'hello_world',
        language: { code: 'en_US' },
      },
    };

    return this.http
      .post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${whatsapp.accessToken}`,
        },
      })
      .pipe(
        map((response) => response.data),
        catchError((error) => {
          console.log(error);
          return of(error);
        }),
      );
  }
}
