import { PrismaClient } from '@prisma/client';

export async function seedStores(prisma: PrismaClient) {
  const store = await prisma.store.upsert({
    where: { name: 'Deposito Central' },
    update: {},
    create: {
      name: 'Deposito Central',
    },
  });
  console.log('- Stores seed created successfully');
  return store;
}
