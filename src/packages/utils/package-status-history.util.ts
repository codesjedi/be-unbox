import { PackageStates } from '@prisma/client';

export type PackageStateSnapshot = {
  id: string;
  status: PackageStates;
};

export type PackageStatusChangeData = {
  packageId: string;
  fromState: PackageStates;
  toState: PackageStates;
  userId: string;
  date?: Date;
};

type PackageStatusChangeWriter = {
  packageStatusChange: {
    createMany: (args: { data: PackageStatusChangeData[] }) => Promise<unknown>;
  };
};

export function buildStatusChangeEntries(
  packages: PackageStateSnapshot[],
  toState: PackageStates,
  userId: string,
  date?: Date,
): PackageStatusChangeData[] {
  return packages
    .filter((pkg) => pkg.status !== toState)
    .map((pkg) => ({
      packageId: pkg.id,
      fromState: pkg.status,
      toState,
      userId,
      date,
    }));
}

export function buildInitialStatusChangeEntry(
  packageId: string,
  state: PackageStates,
  userId: string,
  date?: Date,
): PackageStatusChangeData {
  return {
    packageId,
    fromState: state,
    toState: state,
    userId,
    date,
  };
}

export async function registerPackageStatusChanges(
  writer: PackageStatusChangeWriter,
  packages: PackageStateSnapshot[],
  toState: PackageStates,
  userId: string,
  date?: Date,
): Promise<void> {
  const entries = buildStatusChangeEntries(packages, toState, userId, date);

  if (!entries.length) {
    return;
  }

  await writer.packageStatusChange.createMany({ data: entries });
}
