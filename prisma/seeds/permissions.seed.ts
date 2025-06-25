import { PrismaClient } from '@prisma/client';
import { ALL_PERMISSIONS } from './data/modules-permissions';

export async function seedPermissions(prisma: PrismaClient) {
  for (const permission of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { name: permission },
      create: { name: permission },
      update: {},
    });
  }
  console.log('- Permissions seed created successfully');
}
