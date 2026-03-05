import axios from 'axios';
import { PackageStates, PrismaClient } from '@prisma/client';

type SignInResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
  };
};

type PackageResponse = {
  id: string;
  status: PackageStates;
  trackingId: string;
  userId: string;
  storeId: string;
};

const prisma = new PrismaClient();

function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] || fallback;
  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }
  return value;
}

async function resolveDefaults() {
  const [activeUser, defaultStore, defaultProvider] = await Promise.all([
    prisma.user.findFirst({ where: { active: true }, select: { id: true } }),
    prisma.store.findFirst({ select: { id: true } }),
    prisma.provider.findFirst({ select: { id: true } }),
  ]);

  if (!activeUser) throw new Error('No active user found for TEST_PACKAGE_USER_ID fallback');
  if (!defaultStore) throw new Error('No store found for TEST_PACKAGE_STORE_ID fallback');

  return {
    userId: process.env.TEST_PACKAGE_USER_ID || activeUser.id,
    storeId: process.env.TEST_PACKAGE_STORE_ID || defaultStore.id,
    providerId: process.env.TEST_PACKAGE_PROVIDER_ID || defaultProvider?.id,
  };
}

async function assertStatus(
  client: ReturnType<typeof axios.create>,
  packageId: string,
  expected: PackageStates,
) {
  const pkg = await client.get<PackageResponse>(`/packages/${packageId}`);
  if (pkg.data.status !== expected) {
    throw new Error(
      `Expected package status ${expected} but got ${pkg.data.status}`,
    );
  }
}

async function main() {
  const apiBaseUrl = getEnv('API_BASE_URL', 'http://localhost:3000/api/v1');
  const username = getEnv('TEST_LOGIN_USERNAME');
  const password = getEnv('TEST_LOGIN_PASSWORD');
  const cleanup = (process.env.TEST_CLEANUP || 'true').toLowerCase() !== 'false';

  const defaults = await resolveDefaults();

  const anonymous = axios.create({
    baseURL: apiBaseUrl,
    timeout: 30000,
  });

  console.log(`[flow-test] Login: ${apiBaseUrl}/auth/sign-in`);
  const signIn = await anonymous.post<SignInResponse>('/auth/sign-in', {
    username,
    password,
  });

  const token = signIn.data.accessToken;
  const actorId = signIn.data.user.id;

  const client = axios.create({
    baseURL: apiBaseUrl,
    timeout: 30000,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const trackingId = `FLOW-${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${Math.floor(Math.random() * 10000)}`;

  console.log(`[flow-test] Creating package ${trackingId}`);
  const createPayload: Record<string, unknown> = {
    trackingId,
    description: 'Flow test package - status history validation',
    weight: 0.2,
    status: PackageStates.IN_PROVIDER,
    userId: defaults.userId,
    storeId: defaults.storeId,
  };

  if (defaults.providerId) {
    createPayload.providerId = defaults.providerId;
  }

  const created = await client.post<PackageResponse>('/packages', createPayload);
  const packageId = created.data.id;

  try {
    await assertStatus(client, packageId, PackageStates.IN_PROVIDER);

    console.log('[flow-test] Changing state IN_PROVIDER -> IN_TRANSIT');
    await client.put('/packages/change-state', {
      packages: [packageId],
      state: PackageStates.IN_TRANSIT,
    });
    await assertStatus(client, packageId, PackageStates.IN_TRANSIT);

    console.log('[flow-test] Changing state IN_TRANSIT -> PROCESSING');
    await client.put('/packages/change-state', {
      packages: [packageId],
      state: PackageStates.PROCESSING,
    });
    await assertStatus(client, packageId, PackageStates.PROCESSING);

    console.log('[flow-test] Changing state PROCESSING -> IN_DEPOSIT');
    await client.put('/packages/change-state', {
      packages: [packageId],
      state: PackageStates.IN_DEPOSIT,
    });
    await assertStatus(client, packageId, PackageStates.IN_DEPOSIT);

    const changes = await prisma.packageStatusChange.findMany({
      where: { packageId },
      orderBy: { date: 'asc' },
      select: {
        fromState: true,
        toState: true,
        userId: true,
        date: true,
      },
    });

    const transitions = changes.map((c) => `${c.fromState}->${c.toState}`);
    const expectedTransitions = [
      `${PackageStates.IN_PROVIDER}->${PackageStates.IN_PROVIDER}`,
      `${PackageStates.IN_PROVIDER}->${PackageStates.IN_TRANSIT}`,
      `${PackageStates.IN_TRANSIT}->${PackageStates.PROCESSING}`,
      `${PackageStates.PROCESSING}->${PackageStates.IN_DEPOSIT}`,
    ];

    for (const expectedTransition of expectedTransitions) {
      if (!transitions.includes(expectedTransition)) {
        throw new Error(
          `Missing status change transition: ${expectedTransition}. Got: ${transitions.join(', ')}`,
        );
      }
    }

    const hasActorEntry = changes.some((c) => c.userId === actorId);
    if (!hasActorEntry) {
      throw new Error(
        `No package_status_changes entry created by logged-in user ${actorId}`,
      );
    }

    console.log('[flow-test] SUCCESS');
    console.log(`[flow-test] Package ID: ${packageId}`);
    console.log(`[flow-test] Tracking: ${trackingId}`);
    console.log('[flow-test] Recorded transitions:');
    for (const row of changes) {
      console.log(`  - ${row.fromState} -> ${row.toState} (${row.date.toISOString()}) by ${row.userId}`);
    }
  } finally {
    if (cleanup) {
      console.log('[flow-test] Cleanup enabled, deleting test package and related history');
      await prisma.packageStatusChange.deleteMany({ where: { packageId } });
      await prisma.package.update({
        where: { id: packageId },
        data: { deleted: true, deletedAt: new Date(), deletedBy: actorId },
      });
    } else {
      console.log('[flow-test] Cleanup disabled, keeping test package');
    }
  }
}

main()
  .catch((error) => {
    console.error('[flow-test] FAILED', error?.response?.data || error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
