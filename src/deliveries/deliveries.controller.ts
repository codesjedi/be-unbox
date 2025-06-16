import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DeliveryListDto } from './dtos/delivery-list.dto';
import { ChangeDeliveryStatusDto } from './dtos/change-delivery-status.dto';

@Controller('deliveries')
@ApiBearerAuth('access-token')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get('')
  findAll(@Query() params: DeliveryListDto) {
    return this.deliveriesService.findAll(params);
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

  @Put('user-payment/:id')
  markAsPaid(@Param('id') id: string) {
    return this.deliveriesService.markAsPaid(id);
  }

  @Put('status')
  updateStatus(@Body() payload: ChangeDeliveryStatusDto) {
    return this.deliveriesService.changeStatus(payload);
  }
}
