import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    try {
      await this.mailerService.sendMail({
        to,
        subject: 'Paquete recibido',
        template: 'package-received',
        context: { name },
      });
      this.logger.log(`Correo de bienvenida enviado a ${to}`);
    } catch (error) {
      this.logger.error(`Error enviando email a ${to}`, error.stack);
      throw new Error('No se pudo enviar el correo electrónico');
    }
  }
}
