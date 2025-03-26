import { PrismaClient } from '@prisma/client';

export async function seedDefaultRole(prisma: PrismaClient) {
  const checkRole = await prisma.role.findFirst({
    where: { name: 'Cliente' },
  });

  if (checkRole) {
    console.log('- Skipping role seeding: Cliente already exists');
    console.log(
      '\x1b[31m',
      '- Default role id is',
      checkRole.id,
      'please add this value to your .env file manually!',
      '\x1b[37m',
    );
    return checkRole;
  }

  const role = await prisma.role.upsert({
    where: { name: 'Cliente' },
    create: {
      name: 'Cliente',
    },
    update: {},
  });

  console.log('- Default role "Cliente" created successfully');
  console.log(
    '- Default role id is',
    role.id,
    'please add this value to your .env file manually',
  );
  console.log('- No permissions added to default role, please do it manually');

  return role;
}
