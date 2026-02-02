import { PrismaClient } from '@prisma/client';
import { seedEmailTemplates } from './email-templates.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting email templates sync...');
  await seedEmailTemplates(prisma);
  console.log('Email templates sync completed.');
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
