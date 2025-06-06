import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class SaleExtraItemsRepository {
  constructor(private prisma: PrismaService) {}

  findMany(ids: string[]) {
    return this.prisma.saleExtraItem.findMany({
      where: { id: { in: ids } },
      include: { sale: true },
    });
  }

  linkToInvoice(ids: string[], invoiceId: string) {
    return this.prisma.saleExtraItem.updateMany({
      where: { id: { in: ids } },
      data: { invoiceId },
    });
  }
}
