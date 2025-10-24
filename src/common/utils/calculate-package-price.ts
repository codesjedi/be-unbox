import { Prisma } from '@prisma/client';

type UserWithFees = Prisma.UserGetPayload<{
  include: {
    fees: true;
  };
}>;

type PackageWithProvider = Prisma.PackageGetPayload<{
  include: {
    provider: true
  }
}>

export function calculatePackagePrice(
  pkg: PackageWithProvider,
  linkedUser?: UserWithFees,
) {
  const normalPrice = pkg.weight * pkg.provider.extraFee;
  const discountPrice = pkg.weight * pkg.provider.normalFee;
  const fee = linkedUser?.fees?.filter((fee) => fee.providerId === pkg.providerId)[0];

  if (!linkedUser || linkedUser.feeType === 'STANDARD' || !fee)
    return { normalPrice, discountPrice };

  const preferentialNormalPrice = pkg.weight * fee.extraFee;
  const preferentialDiscountPrice = pkg.weight * fee.normalFee;

  return {
    normalPrice: preferentialNormalPrice || normalPrice,
    discountPrice: preferentialDiscountPrice || discountPrice,
  };
}
