import { Controller, Get, Param, Put, Query } from '@nestjs/common';
import { BackofficeNotificationsService } from './backoffice-notifications.service';
import { BackofficeNotificationListDto } from './dtos/backoffice-notifications-list.dto';
import { ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('backoffice/notifications')
@ApiTags('Backoffice Notifications')
export class BackofficeNotificationsController {
  constructor(
    private readonly backofficeNotificationsService: BackofficeNotificationsService,
  ) {}

  @Get()
  @RequirePermissions(Permissions.BACKOFFICE_NOTIFICATIONS_GET)
  findAll(@Query() params: BackofficeNotificationListDto) {
    return this.backofficeNotificationsService.findAll(params);
  }

  @Put('read/:id')
  @RequirePermissions(Permissions.BACKOFFICE_NOTIFICATIONS_READ)
  markAsReaded(@Param('id') id: string) {
    return this.backofficeNotificationsService.markAsReaded(id);
  }
}
