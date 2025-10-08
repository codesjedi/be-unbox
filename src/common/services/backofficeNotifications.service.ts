import { EventsGateway } from '@common/events.gateway';
import { PrismaService } from '@db/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class BackofficeNotificationsService {
  constructor(private notificationsGateway: EventsGateway, private prisma: PrismaService) { }

  async createNotification(data: Prisma.BackofficeNotificationsCreateInput) {
    const newNotification = await this.prisma.backofficeNotifications.create({
      data
    })

    this.notificationsGateway.emitEvent('backoffice-notifications.new')
    return newNotification;
  }
}
