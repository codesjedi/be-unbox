import { PrismaClient } from '@prisma/client';
import { seedUsers } from './users.seed';
import { seedPermissions } from './permissions.seed';
import { seedReferrals } from './referrals.seed';
import { seedRoles } from './role.seed';
import { seedDefaultRole } from './default-role.seed';
import { seedZonesCitiesAndNeighborhoods } from './cities.seed';
import { seedStores } from './stores.seed';

const prisma = new PrismaClient();

async function main() {
  // seedPermissions must go before seedRoles
  await seedPermissions(prisma);
  const role = await seedRoles(prisma);
  await seedDefaultRole(prisma);
  const referral = await seedReferrals(prisma);
  await seedUsers(prisma, role.id, referral.id);
  await seedStores(prisma);

  await seedZonesCitiesAndNeighborhoods(prisma);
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
