import { PrismaService } from '@db/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class MailRepository {
  constructor(private prisma: PrismaService) {}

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
}
