import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { DailySummaryDto } from './dtos/daily-summary.dto';
import { endOfDay, startOfDay } from 'date-fns';
import { SaleTerms } from '@prisma/client';

@Injectable()
export class ReportsRepository {
  constructor(private prisma: PrismaService) {}

  async dailySummary(params: DailySummaryDto) {
    const withDeliveries = await this.prisma.salePayment.groupBy({
      by: ['verified', 'method', 'currency'],
      _sum: { amount: true },
      where: {
        sale: {
          deliveries: { some: {} },
          createdAt: {
            gte: startOfDay(params.date),
            lte: endOfDay(params.date),
          },
          OR: [
            { saleTerms: SaleTerms.CASH },
            {
              saleTerms: SaleTerms.CREDIT,
              paidAt: {
                gte: startOfDay(params.date),
                lte: endOfDay(params.date),
              },
            },
          ],
        },
      },
    });

    const withoutDeliveries = await this.prisma.salePayment.groupBy({
      by: ['verified', 'method', 'currency'],
      _sum: { amount: true },
      where: {
        sale: {
          deliveries: { none: {} },
          createdAt: {
            gte: startOfDay(params.date),
            lte: endOfDay(params.date),
          },
          OR: [
            { saleTerms: SaleTerms.CASH },
            {
              saleTerms: SaleTerms.CREDIT,
              paidAt: {
                gte: startOfDay(params.date),
                lte: endOfDay(params.date),
              },
            },
          ],
        },
      },
    });

    return { withDeliveries, withoutDeliveries };
  }
}
