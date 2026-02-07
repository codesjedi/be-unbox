import { PrismaClient } from '@prisma/client';
import { Permissions as P } from './data/permissions.enum';

const linkedPermissions = [
  P.USER_GET,
  P.USER_CREATE,
  P.USER_UPDATE,
  P.USER_DELETE,
  P.USER_ADDRESS_GET,
  P.USER_ADDRESS_CREATE,
  P.USER_ADDRESS_UPDATE,
  P.USER_ADDRESS_DELETE,
  P.USER_BILLING_GET,
  P.USER_BILLING_CREATE,
  P.USER_BILLING_UPDATE,
  P.USER_BILLING_DELETE,
  P.USER_FEE_GET,
  P.USER_FEE_CREATE,
  P.USER_FEE_UPDATE,
  P.USER_FEE_DELETE,

  P.PACKAGE_GET,
  P.PACKAGE_CREATE,
  P.PACKAGE_UPDATE,
  P.PACKAGE_UPDATE_STATE,
  P.PACKAGE_IMAGE_UPLOAD,
  P.PACKAGE_IMAGE_DELETE,
  P.PACKAGE_IMAGE_GET,

  P.ROLE_GET,
  P.STORE_GET,

  P.SALE_GET,
  P.SALE_CREATE,
  P.SALE_UPDATE,
  P.SALE_DELETE,

  P.DELIVERY_GET,
  P.DELIVERY_CREATE,
  P.DELIVERY_UPDATE,
  P.DELIVERY_UPDATE_STATUS,
  P.DELIVERY_PROVIDER_GET,

  P.INVOICE_GET,
  P.INVOICE_CREATE,
  P.INVOICE_GENERATE_KUDE,
  P.SIFEN_GET_STATUS,
  P.SIFEN_CHECK_RUC,

  P.REPORT_DAILY_SUMMARY_GET,
  P.GLOBAL_SETTING_GET,
];

export async function seedOperatorRole(prisma: PrismaClient) {
  const roleName = 'Operador';

  const permissions = await prisma.permission.findMany({
    select: { id: true },
    where: { name: { in: linkedPermissions } },
  });

  if (!permissions.length) {
    console.log('- Skipping role seeding: No permissions found');
    return;
  }

  const checkRole = await prisma.role.findFirst({
    where: { name: roleName },
  });

  if (checkRole) {
    console.log(`- Skipping role seeding: ${roleName} already exists`);
    return checkRole;
  }

  const role = await prisma.role.upsert({
    where: { name: roleName },
    create: { name: roleName },
    update: {},
  });

  console.log(`- Role ${roleName} created successfully`);

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: role.id,
      permissionId: permission.id,
    })),
  });

  console.log(`- Linked ${permissions.length} permissions to role ${roleName}`);
  return role;
}
