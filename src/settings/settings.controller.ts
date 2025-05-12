import { Controller, Get } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { GlobalSetting } from './model/global-setting.model';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Global')
@Controller('/global')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('exchange')
  @ApiResponse({ status: 200, type: GlobalSetting })
  getExchange() {
    return this.settingsService.getExchange();
  }
}
