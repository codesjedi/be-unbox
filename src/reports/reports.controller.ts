import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ReportsService } from './reports.service';

import { DailySummaryDto } from './dtos/daily-summary.dto';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('daily-summary')
  @IsPublicApi()
  dailySummary(@Query() params: DailySummaryDto) {
    if (!params.date)
      throw new BadRequestException('Query param "date" is required');

    return this.reportsService.dailySummary(params);
  }
}
