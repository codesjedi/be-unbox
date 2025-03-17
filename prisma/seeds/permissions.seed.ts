import { PrismaClient } from '@prisma/client';

const defaultPermissions = [
  'GET_USERS',
  'CREATE_USER',
  'UPDATE_USER',
  'DELETE_USER',
  'GET_ROLES',
  'CREATE_ROLE',
  'UPDATE_ROLE',
  'DELETE_ROLE',
  'GET_PERMISSIONS',
];

export async function seedPermissions(prisma: PrismaClient) {
  for (const permission of defaultPermissions) {
    await prisma.permission.upsert({
      where: { name: permission },
      create: { name: permission },
      update: {},
    });
  }
  console.log('- Permissions seed created successfully');
}
