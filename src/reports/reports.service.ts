import { Injectable } from '@nestjs/common';
import { ReportsRepository } from './reports.repository';
import { DailySummaryDto } from './dtos/daily-summary.dto';

@Injectable()
export class ReportsService {
  constructor(private reportsRepository: ReportsRepository) {}

  dailySummary(params: DailySummaryDto) {
    return this.reportsRepository.dailySummary(params);
  }
}
