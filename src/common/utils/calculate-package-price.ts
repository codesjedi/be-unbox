import { Package, Prisma } from '@prisma/client';

type UserWithFees = Prisma.UserGetPayload<{
  include: {
    fees: true;
  };
}>;

export function calculatePackagePrice(
  pkg: Package,
  normalFee: number,
  discountFee: number,
  linkedUser?: UserWithFees,
) {
  const normalPrice = pkg.weight * normalFee;
  const discountPrice = pkg.weight * discountFee;
  const fee = linkedUser?.fees?.[0];

  if (!linkedUser || linkedUser.feeType === 'STANDARD' || !fee)
    return { normalPrice, discountPrice };

  const preferentialNormalPrice = pkg.weight * fee.normalFee;
  const preferentialDiscountPrice = pkg.weight * fee.extraFee;

  return {
    normalPrice: preferentialNormalPrice || normalPrice,
    discountPrice: preferentialDiscountPrice || discountPrice,
  };
}
