import { paginate } from '@common/utils/pagination.util';
import { PrismaService } from '@db/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { PackageStates, Prisma } from '@prisma/client';
import { EmailMessageListDto } from './types/MailMessageListDto';
import { endOfDay, startOfDay } from 'date-fns';

@Injectable()
export class MailRepository {
  constructor(private prisma: PrismaService) {}

  findAll(params: EmailMessageListDto) {
    const { from, to, status, recipient, subject } = params;

    const where: Prisma.EmailMessageWhereInput = {};
    const include: Prisma.EmailMessageInclude = {
      events: true,
      sentByUser: {
        select: { username: true },
      },
    };

    if (from && to)
      where.createdAt = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.createdAt = { gte: startOfDay(from) };
    else if (to) where.createdAt = { lte: endOfDay(to) };

    if (status) where.status = status;
    if (recipient)
      where.recipient = { contains: recipient, mode: 'insensitive' };
    if (subject) where.subject = { contains: subject, mode: 'insensitive' };

    return paginate({
      model: this.prisma.emailMessage,
      page: params.page,
      limit: params.limit,
      where: where,
      include,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async create(data: Prisma.EmailMessageCreateInput) {
    return this.prisma.emailMessage.create({ data });
  }

  async update(id: string, data: Prisma.EmailMessageUpdateInput) {
    return this.prisma.emailMessage.update({ where: { id }, data });
  }

  async registerEvent(data: Prisma.EmailEventCreateInput) {
    return this.prisma.emailEvent.create({ data });
  }

  async findByMessageId(messageId: string) {
    return this.prisma.emailMessage.findFirst({
      where: { messageId },
    });
  }

  getUsersByPackageState(state: PackageStates) {
    return this.prisma.user.findMany({
      where: { 
        packages: { some: { status: state } },
        active: true,
      },
      select: { id: true, username: true, code: true, fullName: true },
    });
  }
}
