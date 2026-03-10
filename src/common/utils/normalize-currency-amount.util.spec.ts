import { normalizeCurrencyAmount } from './normalize-currency-amount.util';

describe('normalizeCurrencyAmount', () => {
  it('rounds PYG amounts to the nearest integer', () => {
    expect(normalizeCurrencyAmount(109879.99999999999, 'PYG')).toBe(109880);
    expect(normalizeCurrencyAmount(109880.00000000001, 'PYG')).toBe(109880);
  });

  it('rounds USD amounts to two decimals', () => {
    expect(normalizeCurrencyAmount(16.598187311178247, 'USD')).toBe(16.6);
    expect(normalizeCurrencyAmount(4.921148036253777, 'USD')).toBe(4.93);
  });
});
