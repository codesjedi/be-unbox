import { PrismaClient } from '@prisma/client';

export async function seedReferrals(prisma: PrismaClient) {
  const referral = await prisma.referral.upsert({
    where: { name: 'Vextar Lat' },
    update: {},
    create: {
      name: 'Vextar Lat',
    },
  });
  console.log('- Referrals seed created successfully');
  return referral;
}
