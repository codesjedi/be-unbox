import { Inject, Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ISendMailOptions } from 'nodemailer';
import { MailRepository } from './mail.repository';
import { User } from '@prisma/client';
import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { EmailMessageListDto } from './types/MailMessageListDto';

import { BulkMailDto } from './types/BulkMailDto';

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
  constructor(
    private mailRepository: MailRepository,
    private readonly mailerService: MailerService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) {}

  async findAll(params: EmailMessageListDto) {
    return this.mailRepository.findAll(params);
  }

  private async send(options: CustomMailOptions, sender: User) {
    try {
      const response = await this.mailerService.sendMail({
        ...options,
        headers: {
          'X-SES-CONFIGURATION-SET': 'transactional-emails',
        },
      });

      const messageId = response.response.split(' ')[2];
      this.mailRepository.create({
        messageId,
        from: this.env.mail.from,
        recipient: options.to,
        subject: options.subject,
        sentByUser: { connect: { id: sender.id } },
      });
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
    sender: User,
  ): Promise<boolean> {
    return this.send(
      {
        to,
        subject,
        template,
        context,
      },
      sender,
    );
  }

  /**
   * Envía un correo con un archivo adjunto.
   */
  async sendMailWithAttachment(
    to: string,
    subject: string,
    filePath: string,
    filename: string,
    sender: User,
    template?: availableTemplates,
    context?: Record<string, any>,
  ): Promise<boolean> {
    const normalizedPath = filePath.replace(/[\\]/g, '/');

    return this.send(
      {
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
      },
      sender,
    );
  }

  /**
   * Envía el código de verificación al usuario.
   */
  async sendVerificationCode(
    to: string,
    otpCode: string,
    sender: User,
  ): Promise<boolean> {
    return this.send(
      {
        to,
        subject: 'Código de verificación',
        template: 'verification-code',
        context: {
          otpCode,
        },
      },
      sender,
    );
  }

  async bulkMailPreview(params: BulkMailDto) {
    return this.mailRepository.getUsersByPackageState(params.packageSegment);
  }

  async bulkMailSend(params: BulkMailDto, user: User) {
    const users = await this.mailRepository.getUsersByPackageState(
      params.packageSegment,
    );

    return this.sendBulkMail(
      user,
      params.subject,
      users.map((u) => u.username),
      params.template,
      params.context,
    );

    // return this.mailRepository.getUsersByPackageState(params.packageSegment);
  }

  /**
   * Envía un correo masivo a una lista de destinatarios.
   * La lógica para obtener los clientes ahora debe vivir fuera de este servicio.
   */
  async sendBulkMail(
    sender: User,
    subject: string,
    recipients: string[],
    template: availableTemplates,
    context?: Record<string, any>,
  ): Promise<{ success: number; error: number }> {
    let successCount = 0;
    let errorCount = 0;

    for (const email of recipients) {
      Logger.log(`EMAIL ${template} to ${email}`);

      const wasSent = await this.send(
        {
          to: email,
          subject,
          template,
          context,
        },
        sender,
      );

      if (wasSent) successCount++;
      else errorCount++;
    }

    Logger.log(
      `Bulk mail process finished. Success: ${successCount}, Error: ${errorCount}`,
    );
    return { success: successCount, error: errorCount };
  }
}
