import { Injectable } from '@nestjs/common';
import { CreateDeliveryPriceDto } from './dto/create-delivery-price.dto';
import { UpdateDeliveryPriceDto } from './dto/update-delivery-price.dto';
import { DeliveryPricesRepository } from './delivery-prices.repository';
import { DeliveryPriceListDto } from './dto/delivery-price-list.dto';

@Injectable()
export class DeliveryPricesService {
  constructor(private repository: DeliveryPricesRepository) { }

  create(createDeliveryPriceDto: CreateDeliveryPriceDto) {
    return this.repository.create(createDeliveryPriceDto)
  }

  findAll(params: DeliveryPriceListDto) {
    return this.repository.findAll(params)
  }
  
  findProviders() {
    return this.repository.findProviders()
  }

  findOne(id: string) {
    return this.repository.findOne(id)
  }

  update(id: string, updateDeliveryPriceDto: UpdateDeliveryPriceDto) {
    return this.repository.update(id, updateDeliveryPriceDto)
  }

  remove(id: string) {
    return this.repository.remove(id)
  }
}
