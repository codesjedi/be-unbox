import { calculateInDepositPriceSummary } from './in-deposit-pricing-summary';

describe('calculateInDepositPriceSummary', () => {
  it('keeps the same arithmetic for single-package email and aggregated whatsapp totals', () => {
    const packages = [
      {
        weight: 1,
        exchange: 6700,
        provider: {
          id: 'provider-1',
          normalFee: 18.45,
          extraFee: 20.5,
        },
        user: {
          feeType: 'STANDARD',
          fees: [],
        },
        additionalCosts: [{ cost: 2.05, exchange: 6620 }],
      },
      {
        weight: 2,
        exchange: 6620,
        provider: {
          id: 'provider-1',
          normalFee: 4.1,
          extraFee: 5.125,
        },
        user: {
          feeType: 'STANDARD',
          fees: [],
        },
        additionalCosts: [],
      },
    ];

    const summary = calculateInDepositPriceSummary(packages);
    const singlePackageSummary = calculateInDepositPriceSummary([packages[0]]);

    expect(singlePackageSummary.totalDiscountWithAdditionalGs).toBe(137186);
    expect(summary.totalDiscountWithAdditionalGs).toBe(
      singlePackageSummary.totalDiscountWithAdditionalGs +
        2 * 4.1 * 6620,
    );
  });
});
