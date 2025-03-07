import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const hash = (value: string) => {
  return createHash('md5').update(value).digest('hex');
};

const prisma = new PrismaClient();
async function main() {
  await prisma.user.upsert({
    where: { email: 'alice@prisma.io' },
    update: {},
    create: {
      name: 'Vextar',
      lastName: 'Admin',
      username: 'admin@vextar.lat',
      password: hash('adminp4ss'),
      email: 'admin@vextar.lat',
    },
  });

  console.log('User seed created successfully');
}
main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
