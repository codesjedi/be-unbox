import { Injectable } from '@nestjs/common';
import { DeliveriesRepository } from './deliveries.repository';

@Injectable()
export class DeliveriesService {
  constructor(private deliveriesRepository: DeliveriesRepository) {}

  findAll() {
    return this.deliveriesRepository.findAll();
  }

  findMany(ids: string[]) {
    return this.deliveriesRepository.findMany(ids);
  }

  markAsPaid(id: string) {
    return this.deliveriesRepository.markAsPaid(id);
  }

  getProviders() {
    return this.deliveriesRepository.getProviders();
  }

  providerPriceByCity(providerId: string, cityId: string) {
    return this.deliveriesRepository.providerPriceByCity(providerId, cityId);
  }

  linkToInvoice(ids: string[], invoiceId: string) {
    return this.deliveriesRepository.linkToInvoice(ids, invoiceId);
  }
}
