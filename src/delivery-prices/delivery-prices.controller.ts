import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Query,
} from '@nestjs/common';
import { DeliveryPricesService } from './delivery-prices.service';
import { CreateDeliveryPriceDto } from './dto/create-delivery-price.dto';
import { UpdateDeliveryPriceDto } from './dto/update-delivery-price.dto';
import { DeliveryPriceListDto } from './dto/delivery-price-list.dto';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('delivery-prices')
export class DeliveryPricesController {
  constructor(private readonly deliveryPricesService: DeliveryPricesService) {}

  @Post()
  @RequirePermissions(Permissions.DELIVERY_PROVIDER_UPDATE_CITY_PRICES)
  create(@Body() createDeliveryPriceDto: CreateDeliveryPriceDto) {
    return this.deliveryPricesService.create(createDeliveryPriceDto);
  }

  @Get()
  @RequirePermissions(Permissions.DELIVERY_GET)
  findAll(@Query() params: DeliveryPriceListDto) {
    return this.deliveryPricesService.findAll(params);
  }

  @Get('providers')
  @RequirePermissions(Permissions.DELIVERY_PROVIDER_GET)
  findProviders() {
    return this.deliveryPricesService.findProviders();
  }

  @Get(':id')
  @RequirePermissions(Permissions.DELIVERY_PROVIDER_GET)
  findOne(@Param('id') id: string) {
    return this.deliveryPricesService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(Permissions.DELIVERY_PROVIDER_UPDATE_CITY_PRICES)
  update(
    @Param('id') id: string,
    @Body() updateDeliveryPriceDto: UpdateDeliveryPriceDto,
  ) {
    return this.deliveryPricesService.update(id, updateDeliveryPriceDto);
  }

  @Delete(':id')
  @RequirePermissions(Permissions.DELIVERY_PROVIDER_UPDATE_CITY_PRICES)
  remove(@Param('id') id: string) {
    return this.deliveryPricesService.remove(id);
  }
}
