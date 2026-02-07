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

  const permissions = await prisma.permission.findMany({
    where: {
      name: {
        in: [Permissions.GLOBAL_SETTING_GET, Permissions.PACKAGE_IMAGE_GET],
      },
    },
  });

  if (permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: permissions.map((p) => ({
        roleId: role.id,
        permissionId: p.id,
      })),
      skipDuplicates: true,
    });
    console.log(`- Linked ${permissions.length} permissions to role "Cliente"`);
  }

  return role;
}
