import { PrismaClient } from '@prisma/client';

export async function findBillingById(id: string) {
  const prisma = new PrismaClient();
  const data = await prisma.userBillingData.findFirst({
    where: { id },
  });

  prisma.$disconnect();
  return data;
}
