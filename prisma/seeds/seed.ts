import { PrismaClient } from '@prisma/client';
import { seedUsers } from './users.seed';
import { seedPermissions } from './permissions.seed';
import { seedReferrals } from './referrals.seed';
import { seedRoles } from './role.seed';
import { seedDefaultRole } from './default-role.seed';
import { seedZonesCitiesAndNeighborhoods } from './cities.seed';
import { seedStores } from './stores.seed';
import { seedSettings } from './global_settings.seed';

const prisma = new PrismaClient();

async function main() {
  // seedPermissions must go before seedRoles
  await seedPermissions(prisma);
  const adminRole = await seedRoles(prisma);
  const defaultRole = await seedDefaultRole(prisma);

  const referral = await seedReferrals(prisma);
  await seedSettings(prisma, defaultRole.id);

  await seedStores(prisma);
  await seedUsers(prisma, adminRole.id, referral.id);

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
