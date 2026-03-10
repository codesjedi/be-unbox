type PaymentAmount = {
  amount: string;
};

type IsSalePaymentTotalValidInput = {
  currency: string;
  saleExchange: number;
  expectedTotalUsd: number;
  expectedTotalGs: number;
  payments: PaymentAmount[];
};

export function isSalePaymentTotalValid({
  currency,
  saleExchange,
  expectedTotalUsd,
  expectedTotalGs,
  payments,
}: IsSalePaymentTotalValidInput) {
  if (currency === 'USD') {
    const paymentsTotalUsd = payments.reduce(
      (sum, payment) => sum + parseFloat(payment.amount),
      0,
    );
    return paymentsTotalUsd >= expectedTotalUsd - 60000 / saleExchange;
  }

  if (currency === 'PYG') {
    const paymentsTotalGs = payments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    );
    return paymentsTotalGs >= expectedTotalGs - 60000;
  }

  return false;
}
