import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ISendMailOptions } from 'nodemailer';
import { MailRepository } from './mail.repository';
import {
  EmailFlowType,
  EmailTriggerSource,
  NotificationType,
  PackageStates,
  Prisma,
  Setting,
  User,
} from '@prisma/client';
import { config } from 'src/config';
import { ConfigType } from '@nestjs/config';
import { EmailMessageListDto } from './types/MailMessageListDto';
import handlebars from 'handlebars';

import { BulkMailDto } from './types/BulkMailDto';
import { PrismaService } from '@db/prisma/prisma.service';
import { ContextResolverService } from './context-resolver.service';
import { INACTIVE_CUSTOMER_CAMPAIGN_KEY } from './constants';

type InactiveCustomerCampaignResult = {
  queued: number;
  sent: number;
  failed: number;
  skipped: number;
};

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

type MailTraceability = {
  templateSlug: string;
  flowType: EmailFlowType;
  triggerSource: EmailTriggerSource;
  userId?: string;
  packageId?: string;
  deliveryId?: string;
  saleId?: string;
  invoiceId?: string;
  additionalCostId?: string;
  metadata?: Prisma.InputJsonValue;
};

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
  ) {}

  async findAll(params: EmailMessageListDto) {
    return this.mailRepository.findAll(params);
  }

  private async send(
    options: CustomMailOptions,
    sender: User,
    traceability: MailTraceability,
  ) {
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
        templateSlug: traceability.templateSlug,
        flowType: traceability.flowType,
        triggerSource: traceability.triggerSource,
        ...(traceability.userId && {
          user: {
            connect: { id: traceability.userId },
          },
        }),
        ...(traceability.packageId && {
          package: {
            connect: { id: traceability.packageId },
          },
        }),
        ...(traceability.deliveryId && {
          delivery: {
            connect: { id: traceability.deliveryId },
          },
        }),
        ...(traceability.saleId && {
          sale: {
            connect: { id: traceability.saleId },
          },
        }),
        ...(traceability.invoiceId && {
          invoice: {
            connect: { id: traceability.invoiceId },
          },
        }),
        ...(traceability.additionalCostId && {
          additionalCost: {
            connect: { id: traceability.additionalCostId },
          },
        }),
        ...(traceability.metadata && {
          metadata: traceability.metadata,
        }),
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

      const detectedMarkers = FULL_DOCUMENT_MARKERS.filter(({ regex }) =>
        regex.test(template.body),
      ).map(({ marker }) => marker);

      if (detectedMarkers.length > 0) {
        Logger.warn(
          `[MAIL_TEMPLATE_FULL_DOCUMENT] slug=${slug} markers=${detectedMarkers.join(',')}`,
          'MailService',
        );
      }

      const fullContext = {
        ...context,
        subject: template.subject,
        currentYear: new Date().getFullYear(),
      };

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
      otp?: string;
      userId?: string;
      packageId?: string;
      deliveryId?: string;
      saleId?: string;
      invoiceId?: string;
      subject?: string;
      pdfFilePath?: string;
      pdfFileName?: string;
      deletedBy?: string;
      deletedAt?: Date;
      additionalCostId?: string;
      flowType: EmailFlowType;
      triggerSource: EmailTriggerSource;
      metadata?: Prisma.InputJsonValue;
    },
  ) {
    const templateExists = await this.prisma.emailTemplate.findUnique({
      where: { slug: template },
    });

    if (!templateExists)
      throw new NotFoundException('Template slug does not exists');

    const context = await this.contextResolver.resolve({
      otp: extra.otp,
      packageId: extra.packageId,
      deliveryId: extra.deliveryId,
      userId: extra.userId,
      deletedBy: extra.deletedBy,
      deletedAt: extra.deletedAt,
      additionalCostId: extra.additionalCostId,
    });

    const compiledTemplate = await this.compileTemplate(template, context);

    if (!compiledTemplate)
      throw new InternalServerErrorException('Failed to compile template');

    const mailOptions: CustomMailOptions = {
      to,
      subject: extra.subject || compiledTemplate.subject,
      html: compiledTemplate.html,
    };

    if (extra.pdfFilePath)
      mailOptions.attachments = [
        {
          filename: extra.pdfFileName || 'attachedFile.pdf',
          path: extra.pdfFilePath,
          contentType: 'application/pdf',
        },
      ];

    return await this.send(mailOptions, sender, {
      templateSlug: template,
      flowType: extra.flowType,
      triggerSource: extra.triggerSource,
      userId: extra.userId,
      packageId: extra.packageId,
      deliveryId: extra.deliveryId,
      saleId: extra.saleId,
      invoiceId: extra.invoiceId,
      additionalCostId: extra.additionalCostId,
      metadata: extra.metadata,
    });
  }

  async bulkMailPreview(packageStatus: PackageStates) {
    return this.mailRepository.getUsersByPackageState(packageStatus);
  }

  async sendInactiveCustomerReactivationCampaign(): Promise<InactiveCustomerCampaignResult> {
    const [daysSetting, templateSetting] = await Promise.all([
      this.prisma.globalSetting.findUnique({
        where: { key: 'INACTIVE_CUSTOMER_DAYS_THRESHOLD' as Setting },
      }),
      this.prisma.globalSetting.findUnique({
        where: { key: 'INACTIVE_CUSTOMER_TEMPLATE_SLUG' as Setting },
      }),
    ]);

    if (!daysSetting || !templateSetting) {
      Logger.error(
        '[inactive-customer-campaign] Missing required settings. Skipping execution.',
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    const thresholdDays = parseInt(daysSetting.value, 10);
    if (!Number.isInteger(thresholdDays) || thresholdDays <= 0) {
      Logger.error(
        `[inactive-customer-campaign] Invalid threshold setting value: "${daysSetting.value}".`,
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    const templateSlug = templateSetting.value.trim();
    if (!templateSlug) {
      Logger.error(
        '[inactive-customer-campaign] Template slug setting is empty. Skipping execution.',
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    const systemUserId = process.env.SYSTEM_USER_ID;
    if (!systemUserId) {
      Logger.error(
        '[inactive-customer-campaign] SYSTEM_USER_ID is not configured. Skipping execution.',
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    const [template, systemUser] = await Promise.all([
      this.prisma.emailTemplate.findUnique({
        where: { slug: templateSlug, isActive: true },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: systemUserId },
      }),
    ]);

    if (!template) {
      Logger.error(
        `[inactive-customer-campaign] Template "${templateSlug}" not found or inactive.`,
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    if (!systemUser) {
      Logger.error(
        '[inactive-customer-campaign] SYSTEM_USER_ID is missing or invalid. Skipping execution.',
        'MailService',
      );
      return { queued: 0, sent: 0, failed: 0, skipped: 0 };
    }

    const candidates =
      await this.mailRepository.getInactiveCustomerCandidates(thresholdDays);
    const result: InactiveCustomerCampaignResult = {
      queued: candidates.length,
      sent: 0,
      failed: 0,
      skipped: 0,
    };

    if (candidates.length === 0) {
      Logger.log(
        '[inactive-customer-campaign] No eligible customers found.',
        'MailService',
      );
      return result;
    }

    Logger.log(
      `[inactive-customer-campaign] Starting send for ${candidates.length} customers.`,
      'MailService',
    );

    for (const candidate of candidates) {
      const metadata = JSON.stringify({
        campaign: INACTIVE_CUSTOMER_CAMPAIGN_KEY,
        lastPackageCreatedAt: candidate.lastPackageCreatedAt.toISOString(),
        thresholdDays,
        templateSlug,
      });

      try {
        const wasSent = await this.sendMail(
          candidate.email,
          templateSlug,
          systemUser,
          {
            userId: candidate.id,
            flowType: EmailFlowType.INACTIVE_CUSTOMER_REACTIVATION,
            triggerSource: EmailTriggerSource.CRON,
            metadata: {
              campaignKey: INACTIVE_CUSTOMER_CAMPAIGN_KEY,
              thresholdDays,
            },
          },
        );

        await this.prisma.packageUserNotification.create({
          data: {
            userId: candidate.id,
            type: NotificationType.MAIL,
            receiver: candidate.email,
            message: INACTIVE_CUSTOMER_CAMPAIGN_KEY,
            metadata,
            success: wasSent,
          },
        });

        if (wasSent) {
          result.sent += 1;
        } else {
          result.failed += 1;
        }
      } catch (error) {
        Logger.error(
          `[inactive-customer-campaign] Failed for ${candidate.email}: ${error.message}`,
          'MailService',
        );

        await this.prisma.packageUserNotification.create({
          data: {
            userId: candidate.id,
            type: NotificationType.MAIL,
            receiver: candidate.email,
            message: INACTIVE_CUSTOMER_CAMPAIGN_KEY,
            metadata,
            success: false,
          },
        });

        result.failed += 1;
      }
    }

    Logger.log(
      `[inactive-customer-campaign] Completed. queued=${result.queued} sent=${result.sent} failed=${result.failed} skipped=${result.skipped}`,
      'MailService',
    );

    return result;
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
      Logger.warn(
        '[bulkMailSend] No se encontraron usuarios para el envío.',
        'MailService',
      );
      return { status: 'NO_USERS', count: 0 };
    }

    this._executeBulkSendTask(users, params.templateId, user, params.subject);

    const count = users.length;
    Logger.log(
      `[bulkMailSend] ${count} correos encolados para envío.`,
      'MailService',
    );
    return { status: 'QUEUED', count };
  }

  /**
   * Método privado "Worker".
   */
  private async _executeBulkSendTask(
    users: Array<{ id: string; username: string }>,
    template: string,
    sender: User,
    subject?: string,
  ) {
    Logger.log(
      `[Worker] Iniciando proceso de envío para ${users.length} correos...`,
      'MailService',
    );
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
            flowType: EmailFlowType.BULK_CAMPAIGN,
            triggerSource: EmailTriggerSource.API,
            metadata: subject
              ? {
                  subjectOverride: subject,
                }
              : undefined,
          },
        );

        if (wasSent) successCount++;
        else errorCount++;
      } catch (error) {
        Logger.error(
          `[Worker] Fallo al enviar a ${recipient.username}: ${error.message}`,
          'MailService',
        );
        errorCount++;
      }
    }

    Logger.log(
      `[Worker] Proceso de envío finalizado. Éxito: ${successCount}, Errores: ${errorCount}`,
      'MailService',
    );
  }
}
