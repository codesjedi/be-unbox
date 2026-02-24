import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Request,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions as P } from 'src/auth/types/permissions.enum';
import { CommissionsService } from './commissions.service';
import { CommissionsListDto } from './dto/commissions-list.dto';
import { GenerateLiquidationsDto } from './dto/generate-liquidations.dto';
import { PayLiquidationDto } from './dto/pay-liquidation.dto';
import { RatesListDto } from './dto/rates-list.dto';
import { CreateRateDto } from './dto/create-rate.dto';
import { UpdateRateDto } from './dto/update-rate.dto';

@Controller('commissions')
@ApiTags('Commissions')
@ApiBearerAuth('access-token')
export class CommissionsController {
  constructor(private readonly commissionsService: CommissionsService) {}

  @Get()
  @RequirePermissions(P.COMMISSION_GET)
  findAll(@Query() params: CommissionsListDto) {
    return this.commissionsService.findAll(params);
  }

  @Post('liquidations/generate')
  @RequirePermissions(P.COMMISSION_MARK_PAID)
  generateLiquidations(
    @Body() payload: GenerateLiquidationsDto,
    @Request() req: Request & { user: User },
  ) {
    return this.commissionsService.generateLiquidations(payload, req.user);
  }

  @Put('liquidations/:id/pay')
  @RequirePermissions(P.COMMISSION_MARK_PAID)
  payLiquidation(
    @Param('id') id: string,
    @Body() payload: PayLiquidationDto,
    @Request() req: Request & { user: User },
  ) {
    return this.commissionsService.payLiquidation(id, payload, req.user);
  }

  @Get('rates')
  @RequirePermissions(P.COMMISSION_RATE_GET)
  rates(@Query() params: RatesListDto) {
    return this.commissionsService.getRates(params);
  }

  @Post('rates')
  @RequirePermissions(P.COMMISSION_RATE_CREATE)
  createRate(
    @Body() payload: CreateRateDto,
    @Request() req: Request & { user: User },
  ) {
    return this.commissionsService.createRate(payload, req.user);
  }

  @Put('rates/:id')
  @RequirePermissions(P.COMMISSION_RATE_UPDATE)
  updateRate(@Param('id') id: string, @Body() payload: UpdateRateDto) {
    return this.commissionsService.updateRate(id, payload);
  }

  @Get(':month/:referralId')
  @RequirePermissions(P.COMMISSION_GET)
  findMonthDetail(
    @Param('month') month: string,
    @Param('referralId') referralId: string,
  ) {
    return this.commissionsService.findMonthDetail(month, referralId);
  }
}
