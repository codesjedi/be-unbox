import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Request,
} from '@nestjs/common';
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
import { CreateHolidayDto } from './dtos/create-holiday.dto';
import { UpdateHolidayDto } from './dtos/update-holiday.dto';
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

  @Get('inactive-customer-days')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: GlobalSetting })
  getInactiveCustomerDaysThreshold() {
    return this.settingsService.getInactiveCustomerDaysThreshold();
  }

  @Put('inactive-customer-days')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateInactiveCustomerDaysThreshold(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateInactiveCustomerDaysThreshold(
      body.value,
      req.user,
    );
  }

  @Get('inactive-customer-template')
  @RequirePermissions(P.GLOBAL_SETTING_GET)
  @ApiResponse({ status: 200, type: GlobalSetting })
  getInactiveCustomerTemplateSlug() {
    return this.settingsService.getInactiveCustomerTemplateSlug();
  }

  @Put('inactive-customer-template')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiResponse({ status: 200, type: GlobalSetting })
  updateInactiveCustomerTemplateSlug(
    @Body() body: UpdateSettingDto,
    @Request() req: Request & { user: User },
  ) {
    return this.settingsService.updateInactiveCustomerTemplateSlug(
      body.value,
      req.user,
    );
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

  @Post('holidays')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiOperation({
    summary: 'Crear un día festivo',
    description:
      'Crea un nuevo día festivo. La fecha debe ser única (no puede haber dos holidays en la misma fecha). Los holidays se usan para validar días hábiles en autogestión.',
  })
  @ApiResponse({
    status: 201,
    description: 'Holiday creado exitosamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Error de validación o ya existe un holiday en esa fecha',
  })
  createHoliday(@Body() body: CreateHolidayDto) {
    return this.settingsService.createHoliday(body.date, body.name);
  }

  @Put('holidays/:id')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiOperation({
    summary: 'Actualizar un día festivo',
    description:
      'Actualiza un día festivo existente. Puede actualizar la fecha y/o el nombre. Si se actualiza la fecha, debe ser única.',
  })
  @ApiResponse({
    status: 200,
    description: 'Holiday actualizado exitosamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Error de validación, holiday no encontrado o fecha duplicada',
  })
  @ApiResponse({
    status: 404,
    description: 'Holiday no encontrado',
  })
  updateHoliday(@Param('id') id: string, @Body() body: UpdateHolidayDto) {
    return this.settingsService.updateHoliday(id, body.date, body.name);
  }

  @Delete('holidays/:id')
  @RequirePermissions(P.GLOBAL_SETTING_UPDATE)
  @ApiOperation({
    summary: 'Eliminar un día festivo',
    description:
      'Elimina un día festivo del sistema. Esta acción no se puede deshacer.',
  })
  @ApiResponse({
    status: 200,
    description: 'Holiday eliminado exitosamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Holiday no encontrado',
  })
  @ApiResponse({
    status: 404,
    description: 'Holiday no encontrado',
  })
  deleteHoliday(@Param('id') id: string) {
    return this.settingsService.deleteHoliday(id);
  }
}
