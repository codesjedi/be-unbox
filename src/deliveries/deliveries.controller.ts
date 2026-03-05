import { Body, Controller, Get, Param, Put, Query, Req } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DeliveryListDto } from './dtos/delivery-list.dto';
import { ChangeDeliveryStatusDto } from './dtos/change-delivery-status.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { UpdateDeliveryDto } from './dtos/update-delivery.dto';
import { User } from '@prisma/client';

@Controller('deliveries')
@ApiBearerAuth('access-token')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get('')
  findAll(@Query() params: DeliveryListDto, @Req() req: { user: User }) {
    return this.deliveriesService.findAll(params, req.user);
  }

  @Get('providers')
  @RequirePermissions(P.DELIVERY_PROVIDER_GET)
  getProviders() {
    return this.deliveriesService.getProviders();
  }

  @Get('price/:providerId/:cityId')
  @RequirePermissions(P.DELIVERY_PROVIDER_GET)
  getPriceByCity(
    @Param('providerId') providerId: string,
    @Param('cityId') cityId: string,
  ) {
    return this.deliveriesService.providerPriceByCity(providerId, cityId);
  }

  @Put('user-payment/:id')
  @RequirePermissions(P.DELIVERY_RECEIVE_USER_PAYMENT)
  markAsPaid(@Param('id') id: string) {
    return this.deliveriesService.markAsPaid(id);
  }

  @Put('status')
  @RequirePermissions(P.DELIVERY_UPDATE_STATUS)
  updateStatus(
    @Body() payload: ChangeDeliveryStatusDto,
    @Req() req: { user: User },
  ) {
    return this.deliveriesService.changeStatus(payload, req.user);
  }

  @Put(':id')
  @RequirePermissions(P.DELIVERY_UPDATE)
  update(@Param('id') id: string, @Body() payload: UpdateDeliveryDto) {
    return this.deliveriesService.update(id, payload);
  }
}
