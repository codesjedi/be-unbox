type FeeForPriceCalc = {
  providerId: string | null;
  normalFee: number;
  extraFee: number;
};

type AdditionalCostForPriceCalc = {
  cost: number;
  exchange?: number;
};

type ProviderForPriceCalc = {
  id: string;
  normalFee: number;
  extraFee: number;
} | null;

type UserForPriceCalc = {
  feeType: string;
  fees: FeeForPriceCalc[];
} | null;

export type PackageForInDepositPriceCalc = {
  weight: number;
  exchange: number;
  provider: ProviderForPriceCalc;
  user: UserForPriceCalc;
  additionalCosts?: AdditionalCostForPriceCalc[];
};

export type InDepositPriceSummary = {
  packagesCount: number;
  baseNormal: number;
  baseDiscount: number;
  baseNormalGs: number;
  baseDiscountGs: number;
  additionalCosts: number;
  additionalCostsGs: number;
  totalNormalWithAdditional: number;
  totalDiscountWithAdditional: number;
  totalNormalWithAdditionalGs: number;
  totalDiscountWithAdditionalGs: number;
};

export function calculateInDepositPriceSummary(
  packages: PackageForInDepositPriceCalc[],
): InDepositPriceSummary {
  return packages.reduce(
    (acc, pkg) => {
      const additionalCosts = (pkg.additionalCosts || []).reduce(
        (sum, additional) => sum + additional.cost,
        0,
      );
      const additionalCostsGs = (pkg.additionalCosts || []).reduce(
        (sum, additional) =>
          sum + additional.cost * (additional.exchange || pkg.exchange),
        0,
      );

      const withAdditional = {
        ...acc,
        packagesCount: acc.packagesCount + 1,
        additionalCosts: acc.additionalCosts + additionalCosts,
        additionalCostsGs: acc.additionalCostsGs + additionalCostsGs,
        totalNormalWithAdditional:
          acc.totalNormalWithAdditional + additionalCosts,
        totalDiscountWithAdditional:
          acc.totalDiscountWithAdditional + additionalCosts,
        totalNormalWithAdditionalGs:
          acc.totalNormalWithAdditionalGs + additionalCostsGs,
        totalDiscountWithAdditionalGs:
          acc.totalDiscountWithAdditionalGs + additionalCostsGs,
      };

      if (!pkg.provider) return withAdditional;

      const provider = pkg.provider;
      const relatedFee =
        pkg.user?.fees?.find((fee) => fee.providerId === provider.id) || null;
      const useProviderFee =
        !pkg.user || !relatedFee || pkg.user.feeType === 'STANDARD';

      const normal = useProviderFee
        ? provider.extraFee * pkg.weight
        : relatedFee.extraFee * pkg.weight;
      const discount = useProviderFee
        ? provider.normalFee * pkg.weight
        : relatedFee.normalFee * pkg.weight;
      const normalGs = normal * pkg.exchange;
      const discountGs = discount * pkg.exchange;

      return {
        packagesCount: withAdditional.packagesCount,
        baseNormal: withAdditional.baseNormal + normal,
        baseDiscount: withAdditional.baseDiscount + discount,
        baseNormalGs: withAdditional.baseNormalGs + normalGs,
        baseDiscountGs: withAdditional.baseDiscountGs + discountGs,
        additionalCosts: withAdditional.additionalCosts,
        additionalCostsGs: withAdditional.additionalCostsGs,
        totalNormalWithAdditional:
          withAdditional.totalNormalWithAdditional + normal,
        totalDiscountWithAdditional:
          withAdditional.totalDiscountWithAdditional + discount,
        totalNormalWithAdditionalGs:
          withAdditional.totalNormalWithAdditionalGs + normalGs,
        totalDiscountWithAdditionalGs:
          withAdditional.totalDiscountWithAdditionalGs + discountGs,
      };
    },
    {
      packagesCount: 0,
      baseNormal: 0,
      baseDiscount: 0,
      baseNormalGs: 0,
      baseDiscountGs: 0,
      additionalCosts: 0,
      additionalCostsGs: 0,
      totalNormalWithAdditional: 0,
      totalDiscountWithAdditional: 0,
      totalNormalWithAdditionalGs: 0,
      totalDiscountWithAdditionalGs: 0,
    },
  );
}
