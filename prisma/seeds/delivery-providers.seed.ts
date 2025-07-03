import { PrismaClient } from '@prisma/client';

export async function seedDeliveryProviders(prisma: PrismaClient) {
  await prisma.deliveryProvider.upsert({
    where: { name: 'AEX' },
    update: {},
    create: { name: 'AEX' },
  });
  await prisma.deliveryProvider.upsert({
    where: { name: 'Tercerizado' },
    update: {},
    create: { name: 'Tercerizado' },
  });
  console.log('- deliveryProviders seed created successfully');
}
