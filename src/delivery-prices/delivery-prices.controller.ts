import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { DeliveryPricesService } from './delivery-prices.service';
import { CreateDeliveryPriceDto } from './dto/create-delivery-price.dto';
import { UpdateDeliveryPriceDto } from './dto/update-delivery-price.dto';
import { DeliveryPriceListDto } from './dto/delivery-price-list.dto';

@Controller('delivery-prices')
export class DeliveryPricesController {
  constructor(private readonly deliveryPricesService: DeliveryPricesService) { }

  @Post()
  create(@Body() createDeliveryPriceDto: CreateDeliveryPriceDto) {
    return this.deliveryPricesService.create(createDeliveryPriceDto);
  }

  @Get()
  findAll(@Query() params: DeliveryPriceListDto) {
    return this.deliveryPricesService.findAll(params);
  }

  @Get('providers')
  findProviders() {
    return this.deliveryPricesService.findProviders();
  }


  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.deliveryPricesService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateDeliveryPriceDto: UpdateDeliveryPriceDto) {
    return this.deliveryPricesService.update(id, updateDeliveryPriceDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.deliveryPricesService.remove(id);
  }
}
