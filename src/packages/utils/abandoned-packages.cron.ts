import { PrismaClient } from '@prisma/client';
import { startOfDay, subDays } from 'date-fns';
import cron from 'node-cron';

const prisma = new PrismaClient();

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

      console.log(packages.length, 'packages moved to abandoned successfully')
    } catch (error) {
      console.error(error);
    }
  });
}
