import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import { endOfDay, startOfDay } from 'date-fns';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';

@Injectable()
export class InvoicesRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateInvoiceDto) {
    const { userId, ...rest } = data;

    return this.prisma.invoice.create({
      data: {
        ...rest,
        user: {
          connect: {
            id: userId,
          },
        },
      },
    });
  }

  update(id: string, data: UpdateInvoiceDto) {
    return this.prisma.invoice.update({
      where: { id },
      data,
    });
  }

  updateByLote(lote: string, data: UpdateInvoiceDto) {
    return this.prisma.invoice.update({
      where: { lote },
      data,
    });
  }

  findAll(fechaFrom?: Date, fechaTo?: Date) {
    return this.prisma.invoice.findMany({
      where: {
        createdAt: {
          gte: fechaFrom ? startOfDay(fechaFrom) : undefined,
          lte: fechaTo ? endOfDay(fechaTo) : undefined,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id },
    });

    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }
}
