import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { PrismaService } from '@db/prisma/prisma.service';
import { Package, User } from '@prisma/client';

export type availableTemplates =
  | 'package-received'
  | 'invoice'
  | 'retraso-aduana'
  | 'verification-code';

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

  async sendVerificationCode(to: string, otpCode: string, user: User) {
    const subject = 'Código de verificación';

    try {
      await this.mailerService.sendMail({
        to,
        subject,
        template: 'verification-code',
        context: {
          otpCode,
        },
      });

      await this.prisma.packageUserNotification.create({
        data: {
          receiver: to,
          type: 'MAIL',
          message: subject,
          metadata: JSON.stringify({ otpCode }),
          user: { connect: { id: user.id } },
          success: true,
        },
      });
    } catch (error) {
      Logger.error(`Error enviando email a ${to}`);
      console.error(error);
      await this.prisma.packageUserNotification.create({
        data: {
          receiver: to,
          type: 'MAIL',
          message: subject,
          metadata: JSON.stringify(error),
          user: { connect: { id: user.id } },
          success: false,
        },
      });
    }
  }

  async specialMail() {
    const customers = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        code: true,
        fullName: true,
      },
      where: {
        packages: {
          some: { status: 'IN_TRANSIT' },
        },
      },
    });

    const subject = 'Actualización sobre sus paquetes';

    let successCount = 0;
    let errorCount = 0;

    for (const customer of customers) {
      try {
        await this.mailerService.sendMail({
          to: customer.email,
          subject,
          template: 'retraso-aduana',
        });
        await this.prisma.packageUserNotification.create({
          data: {
            receiver: customer.email,
            type: 'MAIL',
            message: subject,
            metadata: '{}',
            user: { connect: { id: customer.id } },
            success: true,
          },
        });
        successCount++;
      } catch (error) {
        Logger.error(`Error enviando email a ${customer.email}`);
        console.error(error);
        await this.prisma.packageUserNotification.create({
          data: {
            receiver: customer.email,
            type: 'MAIL',
            message: subject,
            metadata: JSON.stringify(error),
            user: { connect: { id: customer.id } },
            success: false,
          },
        });
        errorCount++;
      }
    }
    return { process: 'finished', success: successCount, error: errorCount };
  }
}
