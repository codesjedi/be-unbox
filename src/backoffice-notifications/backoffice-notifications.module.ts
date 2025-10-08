import { Module } from '@nestjs/common';
import { BackofficeNotificationsService } from './backoffice-notifications.service';
import { BackofficeNotificationsController } from './backoffice-notifications.controller';
import { BackofficeNotificationsRepository } from './backoffice-notifications.repository';

@Module({
  controllers: [BackofficeNotificationsController],
  providers: [BackofficeNotificationsService, BackofficeNotificationsRepository],
})
export class BackofficeNotificationsModule {}
