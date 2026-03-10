import { calculateSaleTotals } from './calculate-sale-totals';

describe('calculateSaleTotals', () => {
  it('uses package exchange snapshots instead of the sale exchange for package totals', () => {
    const totals = calculateSaleTotals({
      saleExchange: 6700,
      packages: [
        { amount: 18.45, exchange: 6700 },
        { amount: 2.05, exchange: 6620 },
      ],
      deliveries: [],
      extraItems: [],
    });

    expect(totals.amount).toBeCloseTo(20.5);
    expect(totals.amountGs).toBe(137186);
    expect(totals.totalWithDiscount).toBeCloseTo(20.5);
    expect(totals.totalWithDiscountGs).toBe(137186);
  });

  it('uses the sale exchange snapshot for deliveries and extra items', () => {
    const totals = calculateSaleTotals({
      saleExchange: 6700,
      packages: [{ amount: 10, exchange: 6620 }],
      deliveries: [{ amount: 2 }],
      extraItems: [{ amount: 1.5 }],
    });

    expect(totals.amount).toBeCloseTo(13.5);
    expect(totals.amountGs).toBe(89650);
  });

  it('applies discount amounts with the sale exchange snapshot', () => {
    const totals = calculateSaleTotals({
      saleExchange: 6700,
      packages: [{ amount: 20.5, exchange: 6620 }],
      deliveries: [],
      extraItems: [{ amount: -1.2 }],
    });

    expect(totals.amount).toBeCloseTo(20.5);
    expect(totals.amountGs).toBe(135710);
    expect(totals.discount).toBeCloseTo(-1.2);
    expect(totals.discountGs).toBe(-8040);
    expect(totals.totalWithDiscount).toBeCloseTo(19.3);
    expect(totals.totalWithDiscountGs).toBe(127670);
  });
});
