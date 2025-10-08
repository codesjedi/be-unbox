import { Controller, Get, Query } from '@nestjs/common';
import { BackofficeNotificationsService } from './backoffice-notifications.service';
import { BackofficeNotificationListDto } from './dtos/backoffice-notifications-list.dto';
import { ApiTags } from '@nestjs/swagger';

@Controller('backoffice/notifications')
@ApiTags('Backoffice Notifications')
export class BackofficeNotificationsController {
  constructor(private readonly backofficeNotificationsService: BackofficeNotificationsService) {}

  @Get()
  findAll(@Query() params: BackofficeNotificationListDto) {
    return this.backofficeNotificationsService.findAll(params);
  }
}
