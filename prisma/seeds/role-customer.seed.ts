import { PrismaClient } from '@prisma/client';
import { Permissions } from './data/permissions.enum';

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

  console.log('- Role "Cliente" created successfully');

  await prisma.rolePermission.create({
    data: {
      permission: { connect: { name: Permissions.GLOBAL_SETTING_GET } },
      role: { connect: { id: role.id } },
    },
  });

  console.log('- Linked 1 permission to role "Cliente"');

  return role;
}
