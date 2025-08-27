import { ForbiddenException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { config } from 'src/config';
import { WhatsappRepository } from '../whatsapp.repository';

@Injectable()
export class WebhookService {
  constructor(
    private whatsappRepository: WhatsappRepository,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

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

  async handleWehbookEvent(body: any) {
    if (body.object !== 'whatsapp_business_account')
      return { message: 'EVENT_IGNORED' };

    const entries = body.entry ?? [];

    for (const entry of entries) {
      const changes = entry.changes ?? [];
      for (const change of changes) {
        const value = change.value;
        if (change.field !== 'messages' || !value) continue;

        const statuses = value.statuses ?? [];
        for (const status of statuses) {
          await this._processStatus(status);
        }
      }
    }

    return { message: 'EVENT_RECEIVED' };
  }

  private async _processStatus(status: any) {
    const wamid = status?.id;
    if (!wamid) return;

    try {
      await this.whatsappRepository.processWebhookStatusUpdate(wamid, status);
    } catch (error) {
      Logger.error('Error procesando el estado del webhook:', error);
    }
  }
}
