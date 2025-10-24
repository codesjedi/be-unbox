import { Module } from '@nestjs/common';
import { DeliveryPricesService } from './delivery-prices.service';
import { DeliveryPricesController } from './delivery-prices.controller';
import { DeliveryPricesRepository } from './delivery-prices.repository';

@Module({
  controllers: [DeliveryPricesController],
  providers: [DeliveryPricesService, DeliveryPricesRepository],
})
export class DeliveryPricesModule {}
