import { PrismaClient, PackageStates, NotificationType } from '@prisma/client';
import { subDays, differenceInDays } from 'date-fns';
import cron from 'node-cron';
import axios from 'axios';

const prisma = new PrismaClient();
const SYSTEM_USER_ID = process.env.SYSTEM_USER_ID;
const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL;
const WHATSAPP_NUMBER_ID = process.env.WHATSAPP_NUMBER_ID;
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

const THRESHOLD_DAYS = 15;
const NOTIFICATION_COOLDOWN_DAYS = 7;
const TEMPLATE_NAME = 'recordatorio_paquetes_a_retirar';

type PackageForPriceCalc = {
  weight: number;
  exchange: number;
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
  totalNormal: number;
  totalDiscount: number;
  totalNormalGs: number;
  totalDiscountGs: number;
};

function calculatePriceSummary(packages: PackageForPriceCalc[]): PriceSummary {
  return packages.reduce(
    (acc, pkg) => {
      if (!pkg.provider) {
        return acc;
      }

      const provider = pkg.provider;

      let relatedFees: Array<{ normalFee: number; extraFee: number }> = [];
      if (pkg.user) {
        relatedFees = pkg.user.fees.filter(
          (fee) => fee.providerId === provider.id,
        );
      }

      if (
        !pkg.user ||
        !relatedFees.length ||
        pkg.user.feeType === 'STANDARD'
      ) {
        const normal = acc.totalNormal + provider.extraFee * pkg.weight;
        const discount = acc.totalDiscount + provider.normalFee * pkg.weight;
        const normalGs =
          acc.totalNormalGs + provider.extraFee * pkg.weight * pkg.exchange;
        const discountGs =
          acc.totalDiscountGs +
          provider.normalFee * pkg.weight * pkg.exchange;

        return {
          totalNormal: normal,
          totalDiscount: discount,
          totalNormalGs: normalGs,
          totalDiscountGs: discountGs,
        };
      }

      const fee = relatedFees[0];
      return {
        totalNormal: acc.totalNormal + fee.extraFee * pkg.weight,
        totalDiscount: acc.totalDiscount + fee.normalFee * pkg.weight,
        totalNormalGs:
          acc.totalNormalGs + fee.extraFee * pkg.weight * pkg.exchange,
        totalDiscountGs:
          acc.totalDiscountGs + fee.normalFee * pkg.weight * pkg.exchange,
      };
    },
    {
      totalNormal: 0,
      totalDiscount: 0,
      totalNormalGs: 0,
      totalDiscountGs: 0,
    },
  );
}

async function sendWhatsAppMessage(
  recipient: { id: string; fullName: string; countryCode: string; phone: string },
  packagesCount: number,
  daysInDeposit: number,
  amount: number,
  systemUser: { id: string },
) {
  const amountToEs = (amount: number) => amount.toLocaleString('es-ES', {});
  const phoneNumber = `${recipient.countryCode}${recipient.phone}`;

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
        { type: 'text', text: amountToEs(amount) },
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
      name: TEMPLATE_NAME,
      language: { code: 'es' },
      components: components,
    },
  };

  try {
    const message = await prisma.whatsappMessage.create({
      data: {
        templateName: TEMPLATE_NAME,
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
        metadata: JSON.stringify({ error: error.message }),
      },
    });

    return { success: false, error: error.message };
  }
}

export async function notifyLongDepositPackages() {
  console.log('Iniciando notificación de paquetes con mucho tiempo en depósito...');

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

    const thresholdDate = subDays(new Date(), THRESHOLD_DAYS);
    const cooldownDate = subDays(new Date(), NOTIFICATION_COOLDOWN_DAYS);

    const packagesInDeposit = await prisma.package.findMany({
      where: {
        status: PackageStates.IN_DEPOSIT,
        deleted: false,
        lastStatusChange: {
          lte: thresholdDate,
        },
        userId: {
          not: null,
        },
      },
      select: {
        id: true,
        userId: true,
        lastStatusChange: true,
      },
    });

    if (packagesInDeposit.length === 0) {
      console.log('No se encontraron paquetes con mucho tiempo en depósito.');
      return;
    }

    console.log(
      `Se encontraron ${packagesInDeposit.length} paquetes con ${THRESHOLD_DAYS}+ días en depósito.`,
    );

    const userIds = [
      ...new Set(
        packagesInDeposit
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

    const notifiedUserIds = new Set(
      recentNotifications.map((n) => n.userId),
    );

    const usersToNotify = users.filter(
      (user) => !notifiedUserIds.has(user.id),
    );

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
            lastStatusChange: true,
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
        const amountGs = Number(summary.totalDiscountGs.toFixed(0));

        // Calcular días en depósito basado en el paquete más antiguo
        const oldestPackageDate = userPackages.reduce((oldest, pkg) => {
          if (!pkg.lastStatusChange) return oldest;
          if (!oldest) return pkg.lastStatusChange;
          return pkg.lastStatusChange < oldest ? pkg.lastStatusChange : oldest;
        }, null as Date | null);

        const daysInDeposit = oldestPackageDate
          ? differenceInDays(new Date(), oldestPackageDate)
          : THRESHOLD_DAYS;

        const result = await sendWhatsAppMessage(
          user,
          userPackages.length,
          daysInDeposit,
          amountGs,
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
        console.error(
          `Error procesando usuario ${user.id}:`,
          error.message,
        );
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

