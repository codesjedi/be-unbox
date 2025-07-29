import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import { endOfDay, startOfDay } from 'date-fns';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { paginate } from '@common/utils/pagination.util';
import { InvoicesListDto } from './dto/invoices-list.dto';
import { InvoiceStates, Prisma } from '@prisma/client';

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

  findAll(params: InvoicesListDto) {
    const { search, state, from, to } = params;
    const where: Prisma.InvoiceWhereInput = {};

    if (state) where.status = state;

    if (search)
      where.OR = [
        { companyName: { contains: search } },
        { document: { contains: search } },
      ];

    if (from && to)
      where.createdAt = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.createdAt = { gte: startOfDay(from) };
    else if (to) where.createdAt = { lte: endOfDay(to) };

    return paginate({
      model: this.prisma.invoice,
      page: params.page,
      limit: params.limit,
      where,
      omit: {
        xml: true,
        xmlgenParams: true,
      },

      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id },
    });

    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  async cancel(id: string) {
    const invoice = await this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStates.CANCELED,
      },
    });

    await this.prisma.package.updateMany({
      where: { invoiceId: id },
      data: { invoiceId: null },
    });

    await this.prisma.delivery.updateMany({
      where: { invoiceId: id },
      data: { invoiceId: null },
    });

    await this.prisma.saleExtraItem.updateMany({
      where: { invoiceId: id },
      data: { invoiceId: null },
    });

    return invoice;
  }
}
