import { PackageStates, PrismaClient } from '@prisma/client';
import { startOfDay, subDays } from 'date-fns';
import cron from 'node-cron';
import { registerPackageStatusChanges } from './package-status-history.util';

const prisma = new PrismaClient();
const SYSTEM_USER_ID = process.env.SYSTEM_USER_ID;

export function periodicMoveOldPackagesToAbandoned() {
  return cron.schedule('0 0 * * *', async () => {
    const packages = await prisma.package.findMany({
      where: {
        status: 'IN_DEPOSIT',
        lastStatusChange: {
          lte: startOfDay(subDays(new Date(), 60))
        }
      }
    })

    console.log('Moving', packages.length, 'packages to abandoned.')

    if (!SYSTEM_USER_ID) {
      console.warn(
        'SYSTEM_USER_ID no configurado. No se registrarán cambios en package_status_changes.',
      );
    }
    
    try {
      await prisma.package.updateMany({
        where: {
          status: 'IN_DEPOSIT',
          lastStatusChange: {
            lte: startOfDay(subDays(new Date(), 60))
          },
        },
        data: { 
          status: 'ABANDONED',
          lastStatusChange: new Date()
        }
      })
      if (SYSTEM_USER_ID) {
        await registerPackageStatusChanges(
          prisma,
          packages.map((pkg) => ({ id: pkg.id, status: pkg.status })),
          PackageStates.ABANDONED,
          SYSTEM_USER_ID,
        );
      }

      console.log(packages.length, 'packages moved to abandoned successfully')
    } catch (error) {
      console.error(error);
    }
  });
}
