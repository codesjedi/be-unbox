import {
  FeeType,
  Gender,
  DocumentType,
  DiscoveryMethod,
  PrismaClient,
} from '@prisma/client';
import { pbkdf2Sync, randomBytes } from 'crypto';

function generateSalt(length = 16): string {
  return randomBytes(length).toString('hex');
}

function hash(password: string): string {
  const salt = generateSalt();
  const hash = pbkdf2Sync(password, salt, 26000, 32, 'sha256').toString(
    'base64',
  );
  return `pbkdf2_sha256$${26000}$${salt}$${hash}`;
}

export async function seedUsers(
  prisma: PrismaClient,
  roleId: string,
  referralId: string,
) {
  return prisma.user
    .upsert({
      where: { username: 'admin@vextar.lat' },
      update: {},
      create: {
        name: 'Vextar',
        lastName: 'Admin',
        username: 'admin@vextar.lat',
        password: hash('adminp4ss'),
        email: 'admin@vextar.lat',
        birthDate: new Date(),
        code: 'UB00001',
        feeType: FeeType.STANDARD,
        document: '123456789',
        documentType: DocumentType.RUC,
        discoveryMethod: DiscoveryMethod.RECOMMENDATION,
        gender: Gender.MALE,
        countryCode: '595',
        phone: '991222333',
        referral: {
          connect: { id: referralId },
        },

        role: {
          connect: {
            id: roleId,
          },
        },
      },
    })
    .then(() => {
      console.log('- Users seed created successfully');
    });
}
