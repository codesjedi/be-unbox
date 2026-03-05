import { PackageStates } from '@prisma/client';
import {
  buildInitialStatusChangeEntry,
  buildStatusChangeEntries,
  registerPackageStatusChanges,
} from './package-status-history.util';

describe('package-status-history util', () => {
  it('buildStatusChangeEntries creates entries only for real transitions', () => {
    const entries = buildStatusChangeEntries(
      [
        { id: 'pkg-1', status: PackageStates.IN_DEPOSIT },
        { id: 'pkg-2', status: PackageStates.DELIVERY },
      ],
      PackageStates.DELIVERY,
      'user-1',
      new Date('2026-03-05T10:00:00.000Z'),
    );

    expect(entries).toEqual([
      {
        packageId: 'pkg-1',
        fromState: PackageStates.IN_DEPOSIT,
        toState: PackageStates.DELIVERY,
        userId: 'user-1',
        date: new Date('2026-03-05T10:00:00.000Z'),
      },
    ]);
  });

  it('buildInitialStatusChangeEntry creates snapshot entry from same state', () => {
    const entry = buildInitialStatusChangeEntry(
      'pkg-1',
      PackageStates.IN_DEPOSIT,
      'user-1',
      new Date('2026-03-05T10:00:00.000Z'),
    );

    expect(entry).toEqual({
      packageId: 'pkg-1',
      fromState: PackageStates.IN_DEPOSIT,
      toState: PackageStates.IN_DEPOSIT,
      userId: 'user-1',
      date: new Date('2026-03-05T10:00:00.000Z'),
    });
  });

  it('registerPackageStatusChanges writes createMany only when transitions exist', async () => {
    const createMany = jest.fn().mockResolvedValue({ count: 1 });

    await registerPackageStatusChanges(
      {
        packageStatusChange: {
          createMany,
        },
      },
      [
        { id: 'pkg-1', status: PackageStates.IN_DEPOSIT },
        { id: 'pkg-2', status: PackageStates.DELIVERY },
      ],
      PackageStates.DELIVERY,
      'user-1',
      new Date('2026-03-05T10:00:00.000Z'),
    );

    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany).toHaveBeenCalledWith({
      data: [
        {
          packageId: 'pkg-1',
          fromState: PackageStates.IN_DEPOSIT,
          toState: PackageStates.DELIVERY,
          userId: 'user-1',
          date: new Date('2026-03-05T10:00:00.000Z'),
        },
      ],
    });
  });

  it('registerPackageStatusChanges skips createMany when there are no transitions', async () => {
    const createMany = jest.fn().mockResolvedValue({ count: 0 });

    await registerPackageStatusChanges(
      {
        packageStatusChange: {
          createMany,
        },
      },
      [{ id: 'pkg-1', status: PackageStates.DELIVERY }],
      PackageStates.DELIVERY,
      'user-1',
    );

    expect(createMany).not.toHaveBeenCalled();
  });
});
