import { Body, Controller, Get, Put, Request } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { GlobalSetting } from './model/global-setting.model';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UpdateSettingDto } from './dtos/update-exchange.dto';
import { ChangeListDto } from './dtos/changes-list.dto';
import { User } from '@prisma/client';

@ApiTags('Global')
@Controller('/global')
@ApiBearerAuth('access-token')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('')
  @ApiResponse({ status: 200, type: [GlobalSetting] })
  getSettings() {
    return this.settingsService.findAll();
  }

  @Get('changes')
  @ApiResponse({ status: 200, type: [ChangeListDto] })
  getChanges() {
    return this.settingsService.getChanges();
  }

  @Get('exchange')
  @ApiResponse({ status: 200, type: GlobalSetting })
  getExchange() {
    return this.settingsService.getExchange();
  }

  @Put('exchange')
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateExchange(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateExchange(body.value, req.user);
  }

  // Standard Fee

  @Get('fee')
  @ApiResponse({ status: 200, type: GlobalSetting })
  getStandardFee() {
    return this.settingsService.getStandardFee();
  }

  @Put('fee')
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateStandardFee(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateStandardFee(body.value, req.user);
  }

  @Get('extra-fee')
  @ApiResponse({ status: 200, type: GlobalSetting })
  getExtraFee() {
    return this.settingsService.getExtraFee();
  }

  @Put('extra-fee')
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateExtraFee(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateExtraFee(body.value, req.user);
  }
}
