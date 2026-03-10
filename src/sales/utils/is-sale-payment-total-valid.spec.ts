import { isSalePaymentTotalValid } from './is-sale-payment-total-valid';

describe('isSalePaymentTotalValid', () => {
  it('validates PYG payments against canonical Gs totals', () => {
    const isValid = isSalePaymentTotalValid({
      currency: 'PYG',
      saleExchange: 6700,
      expectedTotalUsd: 20.5,
      expectedTotalGs: 137186,
      payments: [{ amount: '137186' }],
    });

    expect(isValid).toBe(true);
  });

  it('allows the existing tolerance in PYG without converting mixed totals back to USD', () => {
    const isValid = isSalePaymentTotalValid({
      currency: 'PYG',
      saleExchange: 6700,
      expectedTotalUsd: 20.5,
      expectedTotalGs: 137186,
      payments: [{ amount: '77186' }],
    });

    expect(isValid).toBe(true);
  });
});
