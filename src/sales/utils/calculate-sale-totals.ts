type SaleAmountItem = {
  amount: number;
};

type SalePackageAmountItem = SaleAmountItem & {
  exchange: number;
};

type CalculateSaleTotalsInput = {
  saleExchange: number;
  packages: SalePackageAmountItem[];
  deliveries: SaleAmountItem[];
  extraItems: SaleAmountItem[];
};

export type SaleTotals = {
  amount: number;
  amountGs: number;
  discount: number;
  discountGs: number;
  totalWithDiscount: number;
  totalWithDiscountGs: number;
};

export function calculateSaleTotals({
  saleExchange,
  packages,
  deliveries,
  extraItems,
}: CalculateSaleTotalsInput): SaleTotals {
  const packagesUsd = packages.reduce((sum, item) => sum + item.amount, 0);
  const packagesGs = packages.reduce(
    (sum, item) => sum + item.amount * item.exchange,
    0,
  );

  const nonDiscountExtraItems = extraItems.filter((item) => item.amount >= 0);
  const discountExtraItems = extraItems.filter((item) => item.amount < 0);

  const deliveriesUsd = deliveries.reduce((sum, item) => sum + item.amount, 0);
  const deliveriesGs = deliveriesUsd * saleExchange;
  const extraItemsUsd = nonDiscountExtraItems.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const extraItemsGs = extraItemsUsd * saleExchange;
  const discountUsd = discountExtraItems.reduce((sum, item) => sum + item.amount, 0);
  const discountGs = discountUsd * saleExchange;

  const amount = packagesUsd + deliveriesUsd + extraItemsUsd;
  const amountGs = packagesGs + deliveriesGs + extraItemsGs;

  return {
    amount,
    amountGs,
    discount: discountUsd,
    discountGs,
    totalWithDiscount: amount + discountUsd,
    totalWithDiscountGs: amountGs + discountGs,
  };
}
