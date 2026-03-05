import { PrismaClient, PackageStates, NotificationType } from '@prisma/client';
import { subDays, differenceInDays, startOfDay } from 'date-fns';
import cron from 'node-cron';
import axios from 'axios';
import {
  calculateInDepositPriceSummary,
  PackageForInDepositPriceCalc,
} from './in-deposit-pricing-summary';
import { buildWhatsAppPhone } from 'src/whatsapp/utils/phone-normalizer.util';

const prisma = new PrismaClient();
const SYSTEM_USER_ID = process.env.SYSTEM_USER_ID;
const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL;
const WHATSAPP_NUMBER_ID = process.env.WHATSAPP_NUMBER_ID;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

const THRESHOLD_DAYS = 15;
const NOTIFICATION_COOLDOWN_DAYS = 7;
const WHATSAPP_TEMPLATE_NO_STORAGE_LEGACY = 'recordatorio_paquetes_a_retirar';
const WHATSAPP_TEMPLATE_WITH_STORAGE_LEGACY = 'recordatorio_paquetes_a_retirar';
const WHATSAPP_TEMPLATE_NO_STORAGE_BREAKDOWN =
  'recordatorio_paquetes_a_retirar_desglose';
const WHATSAPP_TEMPLATE_WITH_STORAGE_BREAKDOWN =
  'recordatorio_paquetes_a_retirar_desglose';

function getDaysInDepositFromLastEntry(
  statusChanges: Array<{ date: Date }>,
): number {
  const lastInDeposit = statusChanges?.[0]?.date;
  if (!lastInDeposit) return THRESHOLD_DAYS;
  return differenceInDays(startOfDay(new Date()), startOfDay(lastInDeposit));
}

function resolveTemplateCandidates(daysInDeposit: number): string[] {
  if (daysInDeposit > THRESHOLD_DAYS) {
    return [
      WHATSAPP_TEMPLATE_WITH_STORAGE_BREAKDOWN,
      WHATSAPP_TEMPLATE_WITH_STORAGE_LEGACY,
    ];
  }

  return [
    WHATSAPP_TEMPLATE_NO_STORAGE_BREAKDOWN,
    WHATSAPP_TEMPLATE_NO_STORAGE_LEGACY,
  ];
}

function isTemplateConfigError(error: any): boolean {
  const code = error?.response?.data?.error?.code;
  const details =
    error?.response?.data?.error?.error_data?.details?.toLowerCase() || '';
  return (
    code === 132000 ||
    code === 132001 ||
    code === 132012 ||
    details.includes('template')
  );
}

async function sendWhatsAppMessage(
  recipient: {
    id: string;
    fullName: string;
    countryCode: string;
    phone: string;
  },
  packagesCount: number,
  daysInDeposit: number,
  templateCandidates: string[],
  amounts: {
    baseAmountGs: number;
    storageAmountGs: number;
    totalAmountGs: number;
  },
  systemUser: { id: string },
) {
  const amountToEs = (amount: number) => amount.toLocaleString('es-ES', {});
  const phoneNumber = buildWhatsAppPhone(
    recipient.countryCode,
    recipient.phone,
  );

  const url = `${WHATSAPP_API_URL}/${WHATSAPP_NUMBER_ID}/messages`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
  };

  let lastError: any = null;

  for (let index = 0; index < templateCandidates.length; index++) {
    const templateName = templateCandidates[index];
    const isBreakdownTemplate = templateName.includes('desglose');
    const components = [
      {
        type: 'body',
        parameters: isBreakdownTemplate
          ? [
              { type: 'text', text: recipient.fullName },
              { type: 'text', text: packagesCount.toString() },
              { type: 'text', text: daysInDeposit.toString() },
              { type: 'text', text: amountToEs(amounts.baseAmountGs) },
              { type: 'text', text: amountToEs(amounts.storageAmountGs) },
              { type: 'text', text: amountToEs(amounts.totalAmountGs) },
            ]
          : [
              { type: 'text', text: recipient.fullName },
              { type: 'text', text: packagesCount.toString() },
              { type: 'text', text: daysInDeposit.toString() },
              { type: 'text', text: amountToEs(amounts.totalAmountGs) },
            ],
      },
    ];

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'es' },
        components: components,
      },
    };

    const message = await prisma.whatsappMessage.create({
      data: {
        templateName,
        recipientNumber: phoneNumber,
        components: components as any,
        userId: systemUser.id,
        status: 'PENDING',
      },
    });

    try {
      const response = await axios.post(url, payload, { headers });
      const responseData = response.data;

      await prisma.whatsappMessage.update({
        where: { id: message.id },
        data: {
          wamid: responseData.messages[0].id,
          status: 'ACCEPTED',
          initialApiResponse: responseData,
        },
      });

      await prisma.packageUserNotification.create({
        data: {
          userId: recipient.id,
          type: NotificationType.WHATSAPP,
          receiver: phoneNumber,
          message: `Notificación de paquetes en depósito por ${THRESHOLD_DAYS}+ días`,
          metadata: JSON.stringify({
            templateUsed: templateName,
            fallbackApplied: index > 0,
            packagesCount,
            daysInDeposit,
            baseAmountGs: amounts.baseAmountGs,
            storageAmountGs: amounts.storageAmountGs,
            totalAmountGs: amounts.totalAmountGs,
          }),
          success: true,
        },
      });

      return { success: true, messageId: message.id };
    } catch (error: any) {
      lastError = error;
      console.error(
        `Error sending WhatsApp to ${recipient.id} using template ${templateName}:`,
        error.response?.data || error.message,
      );

      await prisma.whatsappMessage.update({
        where: { id: message.id },
        data: {
          status: 'FAILED',
          initialApiResponse: error.response?.data || error,
        },
      });

      const hasNextTemplate = index < templateCandidates.length - 1;
      if (!hasNextTemplate || !isTemplateConfigError(error)) break;
    }
  }

  await prisma.packageUserNotification.create({
    data: {
      userId: recipient.id,
      type: NotificationType.WHATSAPP,
      receiver: phoneNumber,
      message: `Error al enviar notificación de paquetes en depósito`,
      success: false,
      metadata: JSON.stringify({
        templateCandidates,
        packagesCount,
        daysInDeposit,
        baseAmountGs: amounts.baseAmountGs,
        storageAmountGs: amounts.storageAmountGs,
        totalAmountGs: amounts.totalAmountGs,
        error: lastError?.message || 'unknown_error',
      }),
    },
  });

  return { success: false, error: lastError?.message || 'unknown_error' };
}

export async function notifyLongDepositPackages() {
  console.log(
    'Iniciando notificación de paquetes con mucho tiempo en depósito...',
  );

  if (!SYSTEM_USER_ID || SYSTEM_USER_ID === 'your-system-user-uuid-goes-here') {
    console.error(
      'ERROR: SYSTEM_USER_ID no está configurado. Abortando notificaciones.',
    );
    return;
  }

  if (!WHATSAPP_API_URL || !WHATSAPP_NUMBER_ID || !WHATSAPP_ACCESS_TOKEN) {
    console.error(
      'ERROR: Configuración de WhatsApp no encontrada. Abortando notificaciones.',
    );
    return;
  }

  try {
    const systemUser = await prisma.user.findUnique({
      where: { id: SYSTEM_USER_ID },
    });

    if (!systemUser) {
      console.error(
        `ERROR: Usuario del sistema con ID ${SYSTEM_USER_ID} no encontrado. Abortando.`,
      );
      return;
    }

    const cooldownDate = subDays(new Date(), NOTIFICATION_COOLDOWN_DAYS);

    const packagesInDeposit = await prisma.package.findMany({
      where: {
        status: PackageStates.IN_DEPOSIT,
        deleted: false,
        userId: {
          not: null,
        },
      },
      select: {
        id: true,
        userId: true,
        statusChanges: {
          where: {
            toState: PackageStates.IN_DEPOSIT,
          },
          orderBy: { date: 'desc' },
          take: 1,
          select: { date: true },
        },
      },
    });

    const eligiblePackages = packagesInDeposit.filter(
      (pkg) =>
        getDaysInDepositFromLastEntry(pkg.statusChanges) >= THRESHOLD_DAYS,
    );

    if (eligiblePackages.length === 0) {
      console.log('No se encontraron paquetes con mucho tiempo en depósito.');
      return;
    }

    console.log(
      `Se encontraron ${eligiblePackages.length} paquetes con ${THRESHOLD_DAYS}+ días en depósito.`,
    );

    const userIds = [
      ...new Set(
        eligiblePackages
          .map((pkg) => pkg.userId)
          .filter((id): id is string => id !== null),
      ),
    ];

    const users = await prisma.user.findMany({
      where: {
        id: { in: userIds },
        active: true,
      },
      select: {
        id: true,
        fullName: true,
        countryCode: true,
        phone: true,
      },
    });

    const recentNotifications = await prisma.packageUserNotification.findMany({
      where: {
        userId: { in: userIds },
        type: NotificationType.WHATSAPP,
        date: {
          gte: cooldownDate,
        },
        success: true,
      },
      select: {
        userId: true,
      },
    });

    const notifiedUserIds = new Set(recentNotifications.map((n) => n.userId));

    const usersToNotify = users.filter((user) => !notifiedUserIds.has(user.id));

    console.log(
      `${usersToNotify.length} usuarios elegibles para notificación (${userIds.length - usersToNotify.length} omitidos por cooldown).`,
    );

    let successCount = 0;
    let errorCount = 0;

    for (const user of usersToNotify) {
      try {
        const userPackages = await prisma.package.findMany({
          where: {
            userId: user.id,
            status: PackageStates.IN_DEPOSIT,
            deleted: false,
          },
          select: {
            weight: true,
            exchange: true,
            additionalCosts: {
              where: {
                deleted: false,
              },
              select: {
                cost: true,
                exchange: true,
              },
            },
            statusChanges: {
              where: {
                toState: PackageStates.IN_DEPOSIT,
              },
              orderBy: { date: 'desc' },
              take: 1,
              select: { date: true },
            },
            provider: {
              select: {
                id: true,
                normalFee: true,
                extraFee: true,
              },
            },
            user: {
              select: {
                feeType: true,
                fees: {
                  where: {
                    valid: true,
                    validFrom: { lte: new Date() },
                    validTo: { gte: new Date() },
                  },
                  take: 1,
                  select: {
                    providerId: true,
                    normalFee: true,
                    extraFee: true,
                  },
                },
              },
            },
          },
        });

        const summary = calculateInDepositPriceSummary(
          userPackages as PackageForInDepositPriceCalc[],
        );
        const daysInDeposit = userPackages.reduce((maxDays, pkg) => {
          const pkgDays = getDaysInDepositFromLastEntry(pkg.statusChanges);
          return pkgDays > maxDays ? pkgDays : maxDays;
        }, THRESHOLD_DAYS);

        const templateCandidates = resolveTemplateCandidates(daysInDeposit);
        const amounts = {
          baseAmountGs: Number(summary.baseDiscountGs.toFixed(0)),
          storageAmountGs: Number(summary.additionalCostsGs.toFixed(0)),
          totalAmountGs:
            daysInDeposit > THRESHOLD_DAYS
              ? Number(summary.totalDiscountWithAdditionalGs.toFixed(0))
              : Number(summary.baseDiscountGs.toFixed(0)),
        };

        console.log(
          JSON.stringify({
            event: 'long_deposit_notification_amount',
            userId: user.id,
            templateCandidates,
            daysInDeposit,
            baseGs: amounts.baseAmountGs,
            storageGs: amounts.storageAmountGs,
            totalGs: amounts.totalAmountGs,
          }),
        );

        const result = await sendWhatsAppMessage(
          user,
          userPackages.length,
          daysInDeposit,
          templateCandidates,
          amounts,
          systemUser,
        );

        if (result.success) {
          successCount++;
          console.log(
            `Notificación enviada exitosamente a usuario ${user.id} (${user.fullName}).`,
          );
        } else {
          errorCount++;
          console.error(
            `Error al enviar notificación a usuario ${user.id}: ${result.error}`,
          );
        }
      } catch (error: any) {
        errorCount++;
        console.error(`Error procesando usuario ${user.id}:`, error.message);
      }
    }

    console.log(
      `Notificaciones completadas. Exitosas: ${successCount}, Errores: ${errorCount}`,
    );
  } catch (error) {
    console.error(
      'ERROR: Ha ocurrido un error inesperado durante el envío de notificaciones:',
      error,
    );
  }
}

export function periodicLongDepositNotifier() {
  console.log(
    `Configurando cron job de notificaciones de paquetes en depósito para ejecutar "0 9 * * *".`,
  );
  return cron.schedule('0 9 * * *', async () => {
    console.log(
      'CRON: Ejecutando tarea diaria de notificaciones de paquetes en depósito...',
    );
    await notifyLongDepositPackages();
    console.log('CRON: Tarea diaria finalizada.');
  });
}
