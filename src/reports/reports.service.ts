import { Injectable } from '@nestjs/common';
import { ReportsRepository } from './reports.repository';
import { DailySummaryDto } from './dtos/daily-summary.dto';

@Injectable()
export class ReportsService {
  constructor(private reportsRepository: ReportsRepository) {}

  async dailySummary(params: DailySummaryDto) {
    const { withDeliveries, withoutDeliveries } =
      await this.reportsRepository.dailySummary(params);

    const withDelivery = {
      verified: {
        BANK_TRANSFER: {
          PYG: 0,
          USD: 0,
        },
        CASH: {
          PYG: 0,
          USD: 0,
        },
        CARD: {
          PYG: 0,
          USD: 0,
        },
      },
      pending: {
        BANK_TRANSFER: {
          PYG: 0,
          USD: 0,
        },
        CASH: {
          PYG: 0,
          USD: 0,
        },
        CARD: {
          PYG: 0,
          USD: 0,
        },
      },
    };

    const withoutDelivery = {
      verified: {
        BANK_TRANSFER: {
          PYG: 0,
          USD: 0,
        },
        CASH: {
          PYG: 0,
          USD: 0,
        },
        CARD: {
          PYG: 0,
          USD: 0,
        },
      },
      pending: {
        BANK_TRANSFER: {
          PYG: 0,
          USD: 0,
        },
        CASH: {
          PYG: 0,
          USD: 0,
        },
        CARD: {
          PYG: 0,
          USD: 0,
        },
      },
    };

    withDeliveries.forEach(({ verified, method, currency, _sum }) => {
      if (verified) withDelivery.verified[method][currency] = _sum.amount;
      else withDelivery.pending[method][currency] = _sum.amount;
    });

    withoutDeliveries.forEach(({ verified, method, currency, _sum }) => {
      if (verified) withoutDelivery.verified[method][currency] = _sum.amount;
      else withoutDelivery.pending[method][currency] = _sum.amount;
    });

    return { withDelivery, withoutDelivery };
  }
}
