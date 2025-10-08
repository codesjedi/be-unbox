import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { paginate } from '@common/utils/pagination.util';
import { BackofficeNotificationListDto } from './dtos/backoffice-notifications-list.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BackofficeNotificationsRepository {
  constructor(private prisma: PrismaService) { }

  findAll(params: BackofficeNotificationListDto) {
    const where: Prisma.BackofficeNotificationsWhereInput = {}

    if (params.search) {
      where.message = { contains: params.search, mode: 'insensitive' }
    }
    if (params.status) {
      where.isRead = params.status === 'false' ? false : true
    }
    where.isRead = false;

    const orderBy: Prisma.BackofficeNotificationsOrderByWithRelationInput = {
      createdAt: 'desc'
    }

    return paginate({
      model: this.prisma.backofficeNotifications,
      where,
      page: params.page,
      limit: params.limit,
    })
  }

  markAsReaded(id: string) {
    return this.prisma.backofficeNotifications.update({
      where: { id },
      data: { isRead: true }
    })
  }
}
