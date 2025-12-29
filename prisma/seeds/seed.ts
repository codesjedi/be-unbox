import { PrismaClient } from '@prisma/client';
import { seedUsers } from './users.seed';
import { seedPermissions } from './permissions.seed';
import { seedReferrals } from './referrals.seed';
import { seedRoles } from './role-admin.seed';
import { seedDefaultRole } from './role-customer.seed';
import { seedZonesCitiesAndNeighborhoods } from './cities.seed';
import { seedStores } from './stores.seed';
import { seedSettings } from './global_settings.seed';
import { seedOperatorRole } from './role-operator.seed';
import { seedDeliveryProviders } from './delivery-providers.seed';
import { seedEmailTemplates } from './email-templates.seed';
import { seedHolidays } from './holidays.seed';

const prisma = new PrismaClient();

async function main() {
  // seedPermissions must go before seedRoles
  await seedPermissions(prisma);
  const adminRole = await seedRoles(prisma);
  const defaultRole = await seedDefaultRole(prisma);
  const operatorRole = await seedOperatorRole(prisma);
  const deliveryProviders = await seedDeliveryProviders(prisma);

  const referral = await seedReferrals(prisma);
  await seedSettings(prisma, defaultRole.id);

  await seedStores(prisma);
  await seedUsers(
    prisma,
    adminRole.id,
    defaultRole.id,
    operatorRole.id,
    referral.id,
  );

  await seedZonesCitiesAndNeighborhoods(prisma);
  await seedEmailTemplates(prisma);
  await seedHolidays(prisma);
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
