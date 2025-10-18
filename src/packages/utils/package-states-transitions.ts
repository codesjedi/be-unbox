import { BadRequestException } from '@nestjs/common';
import { PackageStates } from '@prisma/client';

const PACKAGE_STATE_TRANSITIONS: Record<PackageStates, PackageStates[]> = {
  IN_PROVIDER: ['IN_TRANSIT'],
  IN_TRANSIT: ['PROCESSING'],
  PROCESSING: ['IN_DEPOSIT'],
  IN_DEPOSIT: ['PREPARING', 'DELIVERY'],
  PREPARING: ['DELIVERED'],
  DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  ABANDONED: ['PREPARING', 'DELIVERY'],
};

export function canTransition(
  current: PackageStates,
  next: PackageStates,
): boolean {
  const canTransition = PACKAGE_STATE_TRANSITIONS[current]?.includes(next);
  return canTransition;
}
