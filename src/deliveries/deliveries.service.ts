import { Injectable } from '@nestjs/common';
import { DeliveriesRepository } from './deliveries.repository';
import { DeliveryListDto } from './dtos/delivery-list.dto';
import { ChangeDeliveryStatusDto } from './dtos/change-delivery-status.dto';
import { UpdateDeliveryDto } from './dtos/update-delivery.dto';
import { User } from '@prisma/client';

@Injectable()
export class DeliveriesService {
  constructor(private deliveriesRepository: DeliveriesRepository) {}

  findAll(params: DeliveryListDto, user: User) {
    return this.deliveriesRepository.findAll(params, user);
  }

  findMany(ids: string[]) {
    return this.deliveriesRepository.findMany(ids);
  }

  update(id: string, payload: UpdateDeliveryDto) {
    return this.deliveriesRepository.update(id, payload);
  }

  markAsPaid(id: string) {
    return this.deliveriesRepository.markAsPaid(id);
  }

  changeStatus(payload: ChangeDeliveryStatusDto, user: User) {
    return this.deliveriesRepository.changeStatus(payload, user);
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
