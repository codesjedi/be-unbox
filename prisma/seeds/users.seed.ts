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
  clientRoleId: string,
  operatorRoleId: string,
  referralId: string,
) {
  const admin = await prisma.user.upsert({
    where: { username: 'admin@vextar.lat' },
    create: {
      name: 'Vextar',
      lastName: 'Admin',
      fullName: 'UB00001 Vextar Admin',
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
    update: {},
  });
  console.log('- ADMIN user created');

  const operator = await prisma.user.upsert({
    where: { username: 'operator@vextar.lat' },
    create: {
      name: 'Vextar',
      lastName: 'Operator',
      fullName: 'UB00002 Vextar Operator',
      username: 'operator@vextar.lat',
      password: hash('adminp4ss'),
      email: 'operator@vextar.lat',
      birthDate: new Date(),
      code: 'UB00002',
      feeType: FeeType.STANDARD,
      document: '12233445566',
      documentType: DocumentType.IDENTITY,
      discoveryMethod: DiscoveryMethod.OTHER,
      gender: Gender.MALE,
      countryCode: '595',
      phone: '991222333',
      referral: { connect: { id: referralId } },
      role: { connect: { id: operatorRoleId } },
    },
    update: {},
  });
  console.log('- OPERATOR user created');

  const client = await prisma.user.upsert({
    where: { username: 'client@vextar.lat' },
    create: {
      name: 'Vextar',
      lastName: 'Client',
      fullName: 'UB00003 Vextar Client',
      username: 'client@vextar.lat',
      password: hash('adminp4ss'),
      email: 'client@vextar.lat',
      birthDate: new Date(),
      code: 'UB00003',
      feeType: FeeType.STANDARD,
      document: '12333445566',
      documentType: DocumentType.IDENTITY,
      discoveryMethod: DiscoveryMethod.SOCIAL_MEDIA,
      gender: Gender.MALE,
      countryCode: '595',
      phone: '991222333',
      referral: { connect: { id: referralId } },
      role: { connect: { id: clientRoleId } },
    },
    update: {},
  });
  console.log('- CLIENT user created');
}
