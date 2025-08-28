import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ISendMailOptions } from 'nodemailer';

export type availableTemplates =
  | 'package-received'
  | 'invoice'
  | 'retraso-aduana'
  | 'verification-code';

interface CustomMailOptions extends ISendMailOptions {
  to: string;
  subject: string;
  template?: availableTemplates;
  context?: Record<string, any>;
  attachments?: {
    filename: string;
    path: string;
    contentType: string;
  }[];
}

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  private async send(options: CustomMailOptions): Promise<boolean> {
    try {
      const response = await this.mailerService.sendMail(options);
      console.log(response);
      return true;
    } catch (error) {
      Logger.error(`Error sending email`, error);
      return false;
    }
  }

  /**
   * Envía un correo utilizando una plantilla y un contexto.
   */
  async sendTemplatedMail(
    to: string,
    subject: string,
    template: availableTemplates,
    context: Record<string, any>,
  ): Promise<boolean> {
    return this.send({
      to,
      subject,
      template,
      context,
    });
  }

  /**
   * Envía un correo con un archivo adjunto.
   */
  async sendMailWithAttachment(
    to: string,
    subject: string,
    filePath: string,
    filename: string,
    template?: availableTemplates,
    context?: Record<string, any>,
  ): Promise<boolean> {
    const normalizedPath = filePath.replace(/[\\]/g, '/');

    return this.send({
      to,
      subject,
      template,
      context,
      attachments: [
        {
          filename,
          path: normalizedPath,
          contentType: 'application/pdf',
        },
      ],
    });
  }

  /**
   * Envía el código de verificación al usuario.
   */
  async sendVerificationCode(to: string, otpCode: string): Promise<boolean> {
    return this.send({
      to,
      subject: 'Código de verificación',
      template: 'verification-code',
      context: {
        otpCode,
      },
    });
  }

  /**
   * Envía un correo masivo a una lista de destinatarios.
   * La lógica para obtener los clientes ahora debe vivir fuera de este servicio.
   */
  async sendBulkMail(
    recipients: string[],
    subject: string,
    template: availableTemplates,
    context?: Record<string, any>,
  ): Promise<{ success: number; error: number }> {
    let successCount = 0;
    let errorCount = 0;

    for (const email of recipients) {
      const wasSent = await this.send({
        to: email,
        subject,
        template,
        context,
      });

      if (wasSent) {
        successCount++;
      } else {
        errorCount++;
      }
    }

    Logger.log(
      `Bulk mail process finished. Success: ${successCount}, Error: ${errorCount}`,
    );
    return { success: successCount, error: errorCount };
  }
}
