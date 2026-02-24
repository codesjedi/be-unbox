import { paginate } from '@common/utils/pagination.util';
import { PrismaService } from '@db/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { NotificationType, PackageStates, Prisma } from '@prisma/client';
import { EmailMessageListDto } from './types/MailMessageListDto';
import { differenceInCalendarDays, endOfDay, startOfDay } from 'date-fns';
import { INACTIVE_CUSTOMER_CAMPAIGN_KEY } from './constants';

type InactiveCustomerCandidate = {
  id: string;
  email: string;
  fullName: string;
  lastPackageCreatedAt: Date;
  lastCampaignSentAt: Date | null;
};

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

  async getInactiveCustomerCandidates(
    thresholdDays: number,
  ): Promise<InactiveCustomerCandidate[]> {
    const users = await this.prisma.user.findMany({
      where: {
        active: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        packages: {
          where: {
            deleted: false,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
          select: {
            createdAt: true,
          },
        },
        notifications: {
          where: {
            type: NotificationType.MAIL,
            message: INACTIVE_CUSTOMER_CAMPAIGN_KEY,
          },
          orderBy: {
            date: 'desc',
          },
          take: 1,
          select: {
            date: true,
          },
        },
      },
    });

    const today = new Date();

    return users
      .map((user) => {
        const lastPackageCreatedAt = user.packages[0]?.createdAt;
        if (!lastPackageCreatedAt) return null;

        const lastCampaignSentAt = user.notifications[0]?.date || null;
        const daysSinceLastPackage = differenceInCalendarDays(
          today,
          lastPackageCreatedAt,
        );
        const hasReachedThreshold = daysSinceLastPackage >= thresholdDays;
        const canReceiveAgain =
          !lastCampaignSentAt || lastCampaignSentAt < lastPackageCreatedAt;

        const email = user.email?.trim();
        const hasValidEmail = Boolean(email);

        if (!hasReachedThreshold || !canReceiveAgain || !hasValidEmail) {
          return null;
        }

        return {
          id: user.id,
          email: email!,
          fullName: user.fullName,
          lastPackageCreatedAt,
          lastCampaignSentAt,
        };
      })
      .filter((candidate): candidate is InactiveCustomerCandidate =>
        Boolean(candidate),
      );
  }
}
