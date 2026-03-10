import { Currency } from '@prisma/client';

export function normalizeCurrencyAmount(
  amount: number,
  currency: Currency | string,
) {
  if (currency === Currency.PYG) {
    return Math.round(amount);
  }

  if (currency === Currency.USD) {
    return Math.ceil(amount * 100) / 100;
  }

  return amount;
}
