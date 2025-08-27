import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, User, WhatsappMessageStatus } from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class WhatsappRepository {
  private webhookStatusMap: Record<string, WhatsappMessageStatus> = {
    sent: 'SENT',
    delivered: 'DELIVERED',
    read: 'READ',
    failed: 'FAILED',
  };

  constructor(private prisma: PrismaService) {}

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
