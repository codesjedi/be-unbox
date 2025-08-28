import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, User, WhatsappMessageStatus } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';
import { WhatsappMessageListDto } from './types/WhatsappMessagesList.dto';
import { endOfDay, startOfDay } from 'date-fns';
import { paginate } from '@common/utils/pagination.util';

@Injectable()
export class WhatsappRepository {
  private webhookStatusMap: Record<string, WhatsappMessageStatus> = {
    sent: 'SENT',
    delivered: 'DELIVERED',
    read: 'READ',
    failed: 'FAILED',
  };

  constructor(private prisma: PrismaService) {}

  async findPaginated(params: WhatsappMessageListDto) {
    const { page, limit, from, to, status, templateName, phoneNumber } = params;
    const where: Prisma.WhatsappMessageWhereInput = {};
    const include: Prisma.WhatsappMessageInclude = {
      user: {
        select: { username: true },
      },
      events: true,
    };

    if (from && to)
      where.createdAt = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.createdAt = { gte: startOfDay(from) };
    else if (to) where.createdAt = { lte: endOfDay(to) };

    if (status) where.status = status;
    if (templateName) where.templateName = templateName;
    if (phoneNumber) where.recipientNumber = { contains: phoneNumber };

    return paginate({
      model: this.prisma.whatsappMessage,
      page: page,
      limit: limit,
      where,
      include,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async createMessage(
    data: Prisma.WhatsappMessageUncheckedCreateInput,
    sentBy: User,
  ) {
    return this.prisma.whatsappMessage.create({
      data: {
        ...data,
        userId: sentBy.id,
      },
    });
  }

  async updateMessage(id: string, data: Prisma.WhatsappMessageUpdateInput) {
    return this.prisma.whatsappMessage.update({
      where: { id },
      data,
    });
  }

  async processWebhookStatusUpdate(wamid: string, statusPayload: any) {
    const newStatus = this.webhookStatusMap[statusPayload.status];

    if (!newStatus) {
      Logger.warn(`Webhook con estado desconocido: ${statusPayload.status}`);
      return;
    }

    return this.prisma.$transaction(async (tx) => {
      const message = await tx.whatsappMessage.findUnique({
        where: { wamid },
      });

      if (!message)
        throw new NotFoundException(
          `Mensaje con wamid ${wamid} no encontrado.`,
        );

      await tx.whatsappMessageEvent.create({
        data: {
          whatsappMessageId: message.id,
          status: newStatus,
          rawWebhook: statusPayload,
        },
      });

      const updatedMessage = await tx.whatsappMessage.update({
        where: { id: message.id },
        data: { status: newStatus },
      });

      return updatedMessage;
    });
  }
}
