import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { PrismaService } from '@db/prisma/prisma.service';
import { Package, User } from '@prisma/client';

export type availableTemplates = 'package-received' | 'invoice';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private prisma: PrismaService,
    private readonly mailerService: MailerService,
  ) {}

  async sendMail(
    to: string,
    subject: string,
    template: availableTemplates,
    hbsContext: any,
    pkg: Package,
    user: User,
  ): Promise<void> {
    try {
      await this.mailerService.sendMail({
        to,
        subject,
        template,
        context: hbsContext,
      });

      await this.prisma.packageUserNotification.create({
        data: {
          receiver: to,
          type: 'MAIL',
          message: subject,
          metadata: JSON.stringify(hbsContext),
          user: { connect: { id: user.id } },
          package: { connect: { id: pkg.id } },
          success: true,
        },
      });
    } catch (error) {
      this.prisma.packageUserNotification.create({
        data: {
          receiver: to,
          type: 'MAIL',
          message: subject,
          metadata: JSON.stringify(hbsContext),
          user: { connect: { id: user.id } },
          package: { connect: { id: pkg.id } },
          success: false,
        },
      });

      this.logger.error(`Error enviando email a ${to}`, error.stack);
    }
  }

  async sendMailWithAttachment(filePath: string, to: string) {
    filePath = filePath.replace(/[\\]/g, '/');

    const payload = {
      to,
      subject: 'KuDE - Comprobante Electrónico',
      template: 'invoice',
      attachments: [
        {
          filename: `factura-unbox.pdf`,
          path: filePath,
          contentType: 'application/pdf',
        },
      ],
    };

    await this.mailerService.sendMail(payload);
  }
}
