import { Inject, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ISendMailOptions } from 'nodemailer';
import { MailRepository } from './mail.repository';
import { PackageStates, User } from '@prisma/client';
import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { EmailMessageListDto } from './types/MailMessageListDto';
import handlebars from 'handlebars';

import { BulkMailDto } from './types/BulkMailDto';
import { PrismaService } from '@db/prisma/prisma.service';
import { ContextResolverService } from './context-resolver.service';

interface CustomMailOptions extends ISendMailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: {
    filename: string;
    path: string;
    contentType: string;
  }[];
}

const FULL_DOCUMENT_MARKERS: Array<{ marker: string; regex: RegExp }> = [
  { marker: '<html', regex: /<html\b/i },
  { marker: '<head', regex: /<head\b/i },
  { marker: '<body', regex: /<body\b/i },
  { marker: 'class="header"', regex: /class\s*=\s*["']header["']/i },
  { marker: 'class="footer"', regex: /class\s*=\s*["']footer["']/i },
];

@Injectable()
export class MailService {
  constructor(
    private mailRepository: MailRepository,
    private readonly mailerService: MailerService,
    private prisma: PrismaService,
    private contextResolver: ContextResolverService,
    @Inject(config.KEY) private env: ConfigType<typeof config>,
  ) { }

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
   * Compila una plantilla de la base de datos (header + body + footer)
   * con el contexto proporcionado.
   */
  private async compileTemplate(
    slug: string,
    context: Record<string, any> = {},
  ): Promise<{ subject: string; html: string } | null> {
    try {
      const [template, header, footer] = await Promise.all([
        this.prisma.emailTemplate.findUnique({
          where: { slug, isActive: true },
        }),
        this.prisma.emailPartial.findUnique({
          where: { key: 'GLOBAL_HEADER' },
        }),
        this.prisma.emailPartial.findUnique({
          where: { key: 'GLOBAL_FOOTER' },
        }),
      ]);

      if (!template) {
        Logger.error(
          `Plantilla de correo con slug "${slug}" no encontrada o inactiva.`,
          'MailService',
        );
        return null;
      }
      if (!header || !footer) {
        Logger.error(
          `Parciales de correo (GLOBAL_HEADER o GLOBAL_FOOTER) no encontrados.`,
          'MailService',
        );
        return null;
      }

      const detectedMarkers = FULL_DOCUMENT_MARKERS
        .filter(({ regex }) => regex.test(template.body))
        .map(({ marker }) => marker);

      if (detectedMarkers.length > 0) {
        Logger.warn(
          `[MAIL_TEMPLATE_FULL_DOCUMENT] slug=${slug} markers=${detectedMarkers.join(',')}`,
          'MailService',
        );
      }

      const fullContext = { ...context, subject: template.subject };

      const compiledSubject = handlebars.compile(template.subject)(fullContext);
      const compiledHeader = handlebars.compile(header.content)(fullContext);
      const compiledBody = handlebars.compile(template.body)(fullContext);
      const compiledFooter = handlebars.compile(footer.content)(fullContext);

      const finalHtml = compiledHeader + compiledBody + compiledFooter;

      return { subject: compiledSubject, html: finalHtml };
    } catch (error) {
      Logger.error(
        `Error compilando la plantilla ${slug}`,
        error,
        'MailService',
      );
      return null;
    }
  }

  /**
   * Envía un correo utilizando una plantilla y un contexto.
   */
  async sendMail(
    to: string,
    template: string,
    sender: User,
    extra: {
      otp?: string,
      userId?: string,
      packageId?: string,
      subject?: string,
      pdfFilePath?: string,
      pdfFileName?: string,
      deletedBy?: string,
      deletedAt?: Date,
      additionalCostId?: string,
    }
  ) {
    const templateExists = await this.prisma.emailTemplate.findUnique({
      where: { slug: template }
    })

    if (!templateExists) throw new NotFoundException("Template slug does not exists")

    const context = await this.contextResolver.resolve({
      otp: extra.otp,
      packageId: extra.packageId,
      userId: extra.userId,
      deletedBy: extra.deletedBy,
      deletedAt: extra.deletedAt,
      additionalCostId: extra.additionalCostId,
    })

    const compiledTemplate = await this.compileTemplate(template, context)

    if (!compiledTemplate) throw new InternalServerErrorException("Failed to compile template")

    const mailOptions: CustomMailOptions = {
      to,
      subject: extra.subject || compiledTemplate.subject,
      html: compiledTemplate.html,
    }

    if (extra.pdfFilePath)
      mailOptions.attachments = [{
        filename: extra.pdfFileName || "attachedFile.pdf",
        path: extra.pdfFilePath,
        contentType: 'application/pdf',
      }]

    return await this.send(mailOptions, sender)
  }


  async bulkMailPreview(packageStatus: PackageStates) {
    return this.mailRepository.getUsersByPackageState(packageStatus);
  }

  /**
     * Método público que llama el controlador.
     * Se ejecuta rápido y retorna de inmediato.
     */
  async bulkMailSend(params: BulkMailDto, user: User) {
    const users = await this.mailRepository.getUsersByPackageState(
      params.packageStatus, 
    );

    if (!users || users.length === 0) {
      Logger.warn('[bulkMailSend] No se encontraron usuarios para el envío.', 'MailService');
      return { status: 'NO_USERS', count: 0 };
    }

    this._executeBulkSendTask(users, params.templateId, user, params.subject);

    const count = users.length;
    Logger.log(`[bulkMailSend] ${count} correos encolados para envío.`, 'MailService');
    return { status: 'QUEUED', count };
  }

  /**
   * Método privado "Worker".
   */
  private async _executeBulkSendTask(
    users: Array<{ id: string; username: string }>,
    template: string,
    sender: User,
    subject?: string
  ) {
    Logger.log(`[Worker] Iniciando proceso de envío para ${users.length} correos...`, 'MailService');
    let successCount = 0;
    let errorCount = 0;

    for (const recipient of users) {
      try {
        const wasSent = await this.sendMail(
          recipient.username, 
          template,
          sender,
          {
            userId: recipient.id,
            subject,
          },
        );

        if (wasSent) successCount++;
        else errorCount++;

      } catch (error) {
        Logger.error(`[Worker] Fallo al enviar a ${recipient.username}: ${error.message}`, 'MailService');
        errorCount++;
      }
    }

    Logger.log(
      `[Worker] Proceso de envío finalizado. Éxito: ${successCount}, Errores: ${errorCount}`,
      'MailService',
    );
  }
}
