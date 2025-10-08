import { Global, Module } from '@nestjs/common';
import { HashService } from './services/hash.service';
import { EventsGateway } from './events.gateway';
import { BackofficeNotificationsService } from './services/backofficeNotifications.service';

@Global()
@Module({
  providers: [HashService, EventsGateway, BackofficeNotificationsService],
  exports: [HashService, EventsGateway, BackofficeNotificationsService],
})
export class CommonModule {}
