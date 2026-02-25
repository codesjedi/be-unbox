import { PrismaClient, PackageStates, NotificationType } from '@prisma/client';
import { subDays, differenceInDays, startOfDay } from 'date-fns';
import cron from 'node-cron';
import axios from 'axios';

const prisma = new PrismaClient();
const SYSTEM_USER_ID = process.env.SYSTEM_USER_ID;
const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL;
const WHATSAPP_NUMBER_ID = process.env.WHATSAPP_NUMBER_ID;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

const THRESHOLD_DAYS = 15;
const NOTIFICATION_COOLDOWN_DAYS = 7;
const WHATSAPP_TEMPLATE_NO_STORAGE =
  process.env.WHATSAPP_LONG_DEPOSIT_TEMPLATE_NO_STORAGE ||
  'recordatorio_paquetes_a_retirar';
const WHATSAPP_TEMPLATE_WITH_STORAGE =
  process.env.WHATSAPP_LONG_DEPOSIT_TEMPLATE_WITH_STORAGE ||
  WHATSAPP_TEMPLATE_NO_STORAGE;

type PackageForPriceCalc = {
  weight: number;
  exchange: number;
  additionalCosts: Array<{
    cost: number;
    exchange: number;
  }>;
  statusChanges: Array<{
    date: Date;
  }>;
  provider: {
    id: string;
    normalFee: number;
    extraFee: number;
  } | null;
  user: {
    feeType: string;
    fees: Array<{
      providerId: string | null;
      normalFee: number;
      extraFee: number;
    }>;
  } | null;
};

type PriceSummary = {
  baseNormalGs: number;
  baseDiscountGs: number;
  additionalCostsGs: number;
  totalNormalWithStorageGs: number;
  totalDiscountWithStorageGs: number;
};

function calculatePriceSummary(packages: PackageForPriceCalc[]): PriceSummary {
  return packages.reduce(
    (acc, pkg) => {
      const additionalCostsGs = (pkg.additionalCosts || []).reduce(
        (sum, additionalCost) =>
          sum + additionalCost.cost * additionalCost.exchange,
        0,
      );

      const accWithAdditional = {
        ...acc,
        additionalCostsGs: acc.additionalCostsGs + additionalCostsGs,
        totalNormalWithStorageGs:
          acc.totalNormalWithStorageGs + additionalCostsGs,
        totalDiscountWithStorageGs:
          acc.totalDiscountWithStorageGs + additionalCostsGs,
      };

      if (!pkg.provider) {
        return accWithAdditional;
      }

      const provider = pkg.provider;

      let relatedFees: Array<{ normalFee: number; extraFee: number }> = [];
      if (pkg.user) {
        relatedFees = pkg.user.fees.filter(
          (fee) => fee.providerId === provider.id,
        );
      }

      if (!pkg.user || !relatedFees.length || pkg.user.feeType === 'STANDARD') {
        const normalGs = provider.extraFee * pkg.weight * pkg.exchange;
        const discountGs = provider.normalFee * pkg.weight * pkg.exchange;

        return {
          baseNormalGs: accWithAdditional.baseNormalGs + normalGs,
          baseDiscountGs: accWithAdditional.baseDiscountGs + discountGs,
          additionalCostsGs: accWithAdditional.additionalCostsGs,
          totalNormalWithStorageGs:
            accWithAdditional.totalNormalWithStorageGs + normalGs,
          totalDiscountWithStorageGs:
            accWithAdditional.totalDiscountWithStorageGs + discountGs,
        };
      }

      const fee = relatedFees[0];
      const normalGs = fee.extraFee * pkg.weight * pkg.exchange;
      const discountGs = fee.normalFee * pkg.weight * pkg.exchange;

      return {
        baseNormalGs: accWithAdditional.baseNormalGs + normalGs,
        baseDiscountGs: accWithAdditional.baseDiscountGs + discountGs,
        additionalCostsGs: accWithAdditional.additionalCostsGs,
        totalNormalWithStorageGs:
          accWithAdditional.totalNormalWithStorageGs + normalGs,
        totalDiscountWithStorageGs:
          accWithAdditional.totalDiscountWithStorageGs + discountGs,
      };
    },
    {
      baseNormalGs: 0,
      baseDiscountGs: 0,
      additionalCostsGs: 0,
      totalNormalWithStorageGs: 0,
      totalDiscountWithStorageGs: 0,
    },
  );
}

function getDaysInDepositFromLastEntry(
  statusChanges: Array<{ date: Date }>,
): number {
  const lastInDeposit = statusChanges?.[0]?.date;
  if (!lastInDeposit) return THRESHOLD_DAYS;
  return differenceInDays(startOfDay(new Date()), startOfDay(lastInDeposit));
}

function resolveTemplateName(daysInDeposit: number): string {
  return daysInDeposit > THRESHOLD_DAYS
    ? WHATSAPP_TEMPLATE_WITH_STORAGE
    : WHATSAPP_TEMPLATE_NO_STORAGE;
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
  templateName: string,
  amounts: {
    baseAmountGs: number;
    storageAmountGs: number;
    totalAmountGs: number;
  },
  systemUser: { id: string },
) {
  const amountToEs = (amount: number) => amount.toLocaleString('es-ES', {});
  const phoneNumber = `${recipient.countryCode}${recipient.phone}`;
  const metadata = {
    templateName,
    packagesCount,
    daysInDeposit,
    baseAmountGs: amounts.baseAmountGs,
    storageAmountGs: amounts.storageAmountGs,
    totalAmountGs: amounts.totalAmountGs,
  };

  // Template parameters:
  // {{1}} = Nombre del cliente
  // {{2}} = Cantidad de paquetes
  // {{3}} = Días en depósito
  // {{4}} = Monto a cancelar (Gs.)
  const components = [
    {
      type: 'body',
      parameters: [
        { type: 'text', text: recipient.fullName },
        { type: 'text', text: packagesCount.toString() },
        { type: 'text', text: daysInDeposit.toString() },
        { type: 'text', text: amountToEs(amounts.totalAmountGs) },
      ],
    },
  ];

  const url = `${WHATSAPP_API_URL}/${WHATSAPP_NUMBER_ID}/messages`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
  };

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

  try {
    const message = await prisma.whatsappMessage.create({
      data: {
        templateName,
        recipientNumber: phoneNumber,
        components: components as any,
        userId: systemUser.id,
        status: 'PENDING',
      },
    });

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
        metadata: JSON.stringify(metadata),
        success: true,
      },
    });

    return { success: true, messageId: message.id };
  } catch (error: any) {
    console.error(
      `Error sending WhatsApp to ${recipient.id}:`,
      error.response?.data || error.message,
    );

    if (error.response?.data?.messages?.[0]?.id) {
      const wamid = error.response.data.messages[0].id;
      const existingMessage = await prisma.whatsappMessage.findUnique({
        where: { wamid },
      });

      if (existingMessage) {
        await prisma.whatsappMessage.update({
          where: { id: existingMessage.id },
          data: {
            status: 'FAILED',
            initialApiResponse: error.response?.data || error,
          },
        });
      }
    }

    await prisma.packageUserNotification.create({
      data: {
        userId: recipient.id,
        type: NotificationType.WHATSAPP,
        receiver: phoneNumber,
        message: `Error al enviar notificación de paquetes en depósito`,
        success: false,
        metadata: JSON.stringify({ ...metadata, error: error.message }),
      },
    });

    return { success: false, error: error.message };
  }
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

        const summary = calculatePriceSummary(
          userPackages as PackageForPriceCalc[],
        );
        const daysInDeposit = userPackages.reduce((maxDays, pkg) => {
          const pkgDays = getDaysInDepositFromLastEntry(pkg.statusChanges);
          return pkgDays > maxDays ? pkgDays : maxDays;
        }, THRESHOLD_DAYS);

        const templateName = resolveTemplateName(daysInDeposit);
        const amounts = {
          baseAmountGs: Number(summary.baseDiscountGs.toFixed(0)),
          storageAmountGs: Number(summary.additionalCostsGs.toFixed(0)),
          totalAmountGs:
            daysInDeposit > THRESHOLD_DAYS
              ? Number(summary.totalDiscountWithStorageGs.toFixed(0))
              : Number(summary.baseDiscountGs.toFixed(0)),
        };

        console.log(
          JSON.stringify({
            event: 'long_deposit_notification_amount',
            userId: user.id,
            templateName,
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
          templateName,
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
