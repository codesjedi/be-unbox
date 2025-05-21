import { Injectable } from '@nestjs/common';
import { DeliveriesRepository } from './deliveries.repository';

@Injectable()
export class DeliveriesService {
  constructor(private deliveriesRepository: DeliveriesRepository) {}

  providerPriceByCity(providerId: string, cityId: string) {
    return this.deliveriesRepository.providerPriceByCity(providerId, cityId);
  }
}
