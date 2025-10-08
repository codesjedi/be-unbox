import { Injectable } from '@nestjs/common';
import { BackofficeNotificationsRepository } from './backoffice-notifications.repository';
import { BackofficeNotificationListDto } from './dtos/backoffice-notifications-list.dto';

@Injectable()
export class BackofficeNotificationsService {
  constructor(private repository: BackofficeNotificationsRepository) { }

  findAll(params: BackofficeNotificationListDto) {
    return this.repository.findAll(params)
  }

  markAsReaded(id: string) {
    return this.repository.markAsReaded(id)
  }
}
