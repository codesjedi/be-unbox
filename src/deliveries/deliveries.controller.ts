import { Controller, Get, Param, Put } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('deliveries')
@ApiBearerAuth('access-token')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get('')
  findAll() {
    return this.deliveriesService.findAll();
  }

  @Get('providers')
  getProviders() {
    return this.deliveriesService.getProviders();
  }

  @Get('price/:providerId/:cityId')
  getPriceByCity(
    @Param('providerId') providerId: string,
    @Param('cityId') cityId: string,
  ) {
    return this.deliveriesService.providerPriceByCity(providerId, cityId);
  }

  @Put('/user-payment/:id')
  markAsPaid(@Param('id') id: string) {
    return this.deliveriesService.markAsPaid(id);
  }
}
