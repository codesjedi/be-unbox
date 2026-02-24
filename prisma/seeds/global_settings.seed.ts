import { PrismaClient, Setting } from '@prisma/client';

export async function seedSettings(prisma: PrismaClient, roleId: string) {
  const defaultSettings: Record<string, string> = {
    [Setting.EXCHANGE]: '8120',
    [Setting.STANDARD_FEE]: '20.50',
    [Setting.STANDARD_FEE_CARD]: '21.58',
    [Setting.DEFAULT_ROLE]: roleId,
    [Setting.MIN_WEIGHT]: '0.1',
    [Setting.PACKAGE_IMAGE_EXPIRATION_DAYS]: '90',
    INACTIVE_CUSTOMER_DAYS_THRESHOLD: '30',
    INACTIVE_CUSTOMER_TEMPLATE_SLUG: 'inactive-customer-reactivation',
  };

  for (const [_key, value] of Object.entries(defaultSettings)) {
    const key = _key as Setting;

    await prisma.globalSetting.upsert({
      where: { key },
      update: {},
      create: {
        key,
        value,
      },
    });
  }

  console.log('- Global settings seed created successfully');
}
