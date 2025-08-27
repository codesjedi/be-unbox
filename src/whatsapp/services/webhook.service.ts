import { ForbiddenException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { config } from 'src/config';

@Injectable()
export class WebhookService {
  constructor(@Inject(config.KEY) private env: ConfigType<typeof config>) {}

  async webhookAuth(mode: string, token: string, challenge: string) {
    const VERIFY_TOKEN = this.env.whatsapp.webhookToken;

    if (mode && token && mode === 'subscribe' && token === VERIFY_TOKEN) {
      Logger.log('Whatsapp Webhook API: Webhook verificado correctamente.');
      return challenge;
    } else {
      Logger.warn('Whatsapp Webhook API: Intento de verificación fallido.');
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
}
