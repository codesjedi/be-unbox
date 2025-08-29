import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { MailRepository } from '../mail.repository';
import { EmailStatus } from '@prisma/client';

@Injectable()
export class AwsWebhooksService {
  constructor(
    private http: HttpService,
    private mailRepository: MailRepository,
  ) {}

  private async handleSubscriptionConfirmation(body: any) {
    this.http.get(body.SubscribeURL).subscribe();
    return 'Subscription confirmed.';
  }

  async handleSesNotification(body: any) {
    if (body.Type === 'SubscriptionConfirmation')
      return this.handleSubscriptionConfirmation(body);

    if (body.Type === 'Notification') {
      const message = JSON.parse(body.Message);
      const eventType = message.eventType.toUpperCase();
      const mailDetails = message.mail;
      const messageId = mailDetails.messageId;

      const email = await this.mailRepository.findByMessageId(messageId);

      if (!email) {
        Logger.warn(`No se encontró el correo con ID ${messageId}`);
        return;
      }

      try {
        await this.mailRepository.registerEvent({
          details: mailDetails,
          type: eventType as EmailStatus,
          email: { connect: { id: email.id } },
        });

        await this.mailRepository.update(email.id, {
          status: eventType as EmailStatus,
        });
      } catch (error) {
        Logger.error(`Error Processing SNS EVENT: ${error}`);
      }
    }
    return 'Notification processed.';
  }
}
