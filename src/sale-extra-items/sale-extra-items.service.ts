import { Injectable } from '@nestjs/common';
import { SaleExtraItemsRepository } from './sale-extra-items.repository';

@Injectable()
export class SaleExtraItemsService {
  constructor(private extraItemsRepository: SaleExtraItemsRepository) {}

  findMany(ids: string[]) {
    return this.extraItemsRepository.findMany(ids);
  }

  linkToInvoice(ids: string[], invoiceId: string) {
    return this.extraItemsRepository.linkToInvoice(ids, invoiceId);
  }
}
