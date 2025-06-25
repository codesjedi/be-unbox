import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ReportsService } from './reports.service';
import { DailySummaryDto } from './dtos/daily-summary.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('reports')
@ApiTags('Reports')
@ApiBearerAuth('access-token')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('daily-summary')
  @RequirePermissions(P.REPORT_DAILY_SUMMARY_GET)
  dailySummary(@Query() params: DailySummaryDto) {
    if (!params.date)
      throw new BadRequestException('Query param "date" is required');

    return this.reportsService.dailySummary(params);
  }
}
