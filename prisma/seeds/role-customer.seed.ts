import { PrismaClient } from '@prisma/client';

export async function seedDefaultRole(prisma: PrismaClient) {
  const checkRole = await prisma.role.findFirst({
    where: { name: 'Cliente' },
  });

  if (checkRole) return checkRole;

  const role = await prisma.role.upsert({
    where: { name: 'Cliente' },
    create: { name: 'Cliente' },
    update: {},
  });

  console.log(
    '- No permissions added to default role "Cliente", please do it manually',
  );

  return role;
}
