import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { DailySummaryDto } from './dtos/daily-summary.dto';
import { endOfDay, startOfDay } from 'date-fns';

@Injectable()
export class ReportsRepository {
  constructor(private prisma: PrismaService) {}

  dailySummary(params: DailySummaryDto) {
    return this.prisma.salePayment.groupBy({
      by: ['verified', 'method'],
      _sum: {
        amount: true,
      },
      where: {
        sale: {
          createdAt: {
            gte: startOfDay(params.date),
            lte: endOfDay(params.date),
          },
          deliveries: {
            some: {},
          },
        },
      },
    });
  }
}
