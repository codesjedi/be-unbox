import { PrismaClient } from '@prisma/client';

export async function seedRoles(prisma: PrismaClient) {
  const permissions = await prisma.permission.findMany({
    select: { id: true },
  });

  if (!permissions.length) {
    console.log('- Skipping role seeding: No permissions found');
    return;
  }

  const checkRole = await prisma.role.findFirst({
    where: { name: 'Administrador' },
  });

  if (checkRole) {
    console.log('- Skipping role seeding: Administrador already exists');
    return checkRole;
  }

  const role = await prisma.role.upsert({
    where: { name: 'Administrador' },
    create: {
      name: 'Administrador',
    },
    update: {},
  });

  console.log('- Role Administrator created successfully');

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: role.id,
      permissionId: permission.id,
    })),
  });

  console.log(
    `- Linked ${permissions.length} permissions to role Administrador`,
  );

  return role;
}
