import { Injectable } from '@nestjs/common';
import { DeliveriesRepository } from './deliveries.repository';

@Injectable()
export class DeliveriesService {
  constructor(private deliveriesRepository: DeliveriesRepository) {}

  findAll() {
    return this.deliveriesRepository.findAll();
  }

  providerPriceByCity(providerId: string, cityId: string) {
    return this.deliveriesRepository.providerPriceByCity(providerId, cityId);
  }
}
