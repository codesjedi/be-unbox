import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ReportsService } from './reports.service';
import { DailySummaryDto } from './dtos/daily-summary.dto';

@Controller('reports')
@ApiTags('Reports')
@ApiBearerAuth('access-token')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('daily-summary')
  dailySummary(@Query() params: DailySummaryDto) {
    if (!params.date)
      throw new BadRequestException('Query param "date" is required');

    return this.reportsService.dailySummary(params);
  }
}
