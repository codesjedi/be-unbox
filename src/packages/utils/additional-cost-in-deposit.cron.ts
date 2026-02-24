import { PrismaClient, PackageStates } from '@prisma/client';
import { startOfDay, differenceInDays } from 'date-fns';
import cron from 'node-cron';

const prisma = new PrismaClient();
const SYSTEM_USER_ID = process.env.SYSTEM_USER_ID;

const COST_DESCRIPTION = 'Costo adicional por tiempo en deposito';
const GRACE_PERIOD_DAYS = 15;

function getDailyStorageFeeGs(weight: number): number {
  if (weight <= 5) {
    return 1000; // 1000 Gs por día (hasta 5kg)
  }
  if (weight <= 10) {
    return 2000; // 2000 Gs por día (paquetes hasta 10kg)
  }
  return 5000; // 5000 Gs por día (superiores a 10kg)
}

/**
 * Lógica principal para calcular y aplicar costos de almacenamiento.
 * Esta función puede ser llamada manualmente o por el cron.
 */
export async function calculateStorageCosts() {
  console.log('Iniciando cálculo de costos de almacenamiento...');

  if (!SYSTEM_USER_ID || SYSTEM_USER_ID === 'your-system-user-uuid-goes-here') {
    console.error(
      'ERROR: SYSTEM_USER_ID no está configurado. Abortando cálculo de costos.',
    );
    return;
  }

  try {
    const exchangeSetting = await prisma.globalSetting.findUnique({
      where: { key: 'EXCHANGE' },
    });

    if (!exchangeSetting || !exchangeSetting.value) {
      console.error(
        'ERROR: Tasa de cambio (EXCHANGE) no encontrada en GlobalSetting. Abortando.',
      );
      return;
    }

    const exchangeRate = parseFloat(exchangeSetting.value);
    if (isNaN(exchangeRate) || exchangeRate <= 0) {
      console.error(
        `ERROR: Tasa de cambio inválida: ${exchangeSetting.value}. Abortando.`,
      );
      return;
    }

    const systemUser = await prisma.user.findUnique({
      where: { id: SYSTEM_USER_ID },
      select: { id: true },
    });

    if (!systemUser) {
      console.error(
        `ERROR: Usuario del sistema con ID ${SYSTEM_USER_ID} no encontrado. Abortando cálculo de costos.`,
      );
      return;
    }

    // 2. Buscar todos los paquetes en depósito
    const packagesInDeposit = await prisma.package.findMany({
      where: {
        status: PackageStates.IN_DEPOSIT,
      },
      select: {
        id: true,
        weight: true,
      },
    });

    if (packagesInDeposit.length === 0) {
      console.log('No packages found in deposit. Job finished.');
      return;
    }

    console.log(
      `Found ${packagesInDeposit.length} packages in deposit. Processing...`,
    );

    const today = startOfDay(new Date());
    let packagesProcessed = 0;

    // 3. Iterar sobre cada paquete
    for (const pkg of packagesInDeposit) {
      // 4. Buscar cuándo entró a depósito
      const depositEntry = await prisma.packageStatusChange.findFirst({
        where: {
          packageId: pkg.id,
          toState: PackageStates.IN_DEPOSIT,
        },
        orderBy: {
          date: 'desc', // Obtener el último evento de entrada a depósito
        },
      });

      if (!depositEntry) {
        console.warn(
          `Package ${pkg.id} está IN_DEPOSIT pero no tiene registro en PackageStatusChange. Omitiendo.`,
        );
        continue;
      }

      const depositDate = startOfDay(depositEntry.date);
      const daysInDeposit = differenceInDays(today, depositDate);

      // 5. Verificar si ha pasado el período de gracia
      if (daysInDeposit <= GRACE_PERIOD_DAYS) {
        // Aún no se cobra
        continue;
      }

      const daysOverdue = daysInDeposit - GRACE_PERIOD_DAYS;

      // 6. Calcular el costo
      const dailyFeeGs = getDailyStorageFeeGs(pkg.weight);
      const totalCostGs = dailyFeeGs * daysOverdue;
      const totalCostUsd = totalCostGs / exchangeRate;

      // 7. Buscar si ya existe un costo adicional para actualizarlo
      const existingCost = await prisma.packageAdditionalCost.findFirst({
        where: {
          packageId: pkg.id,
          description: COST_DESCRIPTION,
          deleted: false,
        },
      });

      if (existingCost) {
        // 8a. Actualizar el costo existente
        await prisma.packageAdditionalCost.update({
          where: {
            id: existingCost.id,
          },
          data: {
            cost: totalCostUsd, // Actualiza al costo total calculado hoy
            exchange: exchangeRate, // Actualiza a la tasa de cambio de hoy
            updatedAt: new Date(),
          },
        });
      } else {
        // 8b. Crear un nuevo registro de costo adicional
        await prisma.packageAdditionalCost.create({
          data: {
            packageId: pkg.id,
            description: COST_DESCRIPTION,
            cost: totalCostUsd,
            exchange: exchangeRate,
            createdBy: systemUser.id, // Asignar al usuario "Sistema"
          },
        });
      }
      packagesProcessed++;
    } // Fin del bucle for

    console.log(
      `Storage cost calculation finished. Processed ${packagesProcessed} packages.`,
    );
  } catch (error) {
    console.error(
      'ERROR: Ha ocurrido un error inesperado durante el cálculo de costos de almacenamiento:',
      error,
    );
  }
}

/**
 * Configura e inicia el cron job que se ejecuta diariamente a las 00:00.
 * Llama a la lógica principal de calculateStorageCosts.
 */
export function periodicStorageCostCalculator() {
  console.log(
    'Configurando cron job de costos de almacenamiento para ejecutar "0 0 * * *".',
  );
  // '0 0 * * *' = todos los días a las 00:00 (medianoche)
  return cron.schedule('0 0 * * *', async () => {
    console.log('CRON: Ejecutando tarea diaria de costos de almacenamiento...');
    await calculateStorageCosts();
    console.log('CRON: Tarea diaria finalizada.');
  });
}
