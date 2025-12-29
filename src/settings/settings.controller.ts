import { Body, Controller, Get, Put, Request } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { GlobalSetting } from './model/global-setting.model';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UpdateSettingDto } from './dtos/update-exchange.dto';
import { ChangeListDto } from './dtos/changes-list.dto';
import { User } from '@prisma/client';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@ApiTags('Global')
@Controller('/global')
@ApiBearerAuth('access-token')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: [GlobalSetting] })
  getSettings() {
    return this.settingsService.findAll();
  }

  @Get('changes')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: [ChangeListDto] })
  getChanges() {
    return this.settingsService.getChanges();
  }

  @Get('exchange')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: GlobalSetting })
  getExchange() {
    return this.settingsService.getExchange();
  }

  @Put('exchange')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateExchange(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateExchange(body.value, req.user);
  }

  // Standard Fee

  @Get('fee')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: GlobalSetting })
  getStandardFee() {
    return this.settingsService.getStandardFee();
  }

  @Put('fee')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateStandardFee(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateStandardFee(body.value, req.user);
  }

  @Get('extra-fee')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: GlobalSetting })
  getExtraFee() {
    return this.settingsService.getExtraFee();
  }

  @Put('extra-fee')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateExtraFee(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateExtraFee(body.value, req.user);
  }

  @Get('holidays')
  @ApiOperation({
    summary: 'Obtener días festivos',
    description:
      'Retorna la lista de días festivos configurados en el sistema. Útil para que el frontend pueda validar días hábiles en autogestión y mostrar días no disponibles en el calendario. Estos días se excluyen del cálculo de días hábiles junto con los fines de semana.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Lista de días festivos ordenados por fecha. Cada holiday incluye: id, date, name, createdAt, updatedAt.',
  })
  getHolidays() {
    return this.settingsService.getHolidays();
  }
}
