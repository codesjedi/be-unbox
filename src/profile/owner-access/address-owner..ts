import { PrismaClient } from '@prisma/client';

export async function findUserAddressById(id: string) {
  const prisma = new PrismaClient();
  const data = await prisma.userAddress.findFirst({
    where: { id },
  });

  prisma.$disconnect();
  return data;
}
