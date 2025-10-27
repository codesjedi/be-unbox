import {
  Controller,
  Post,
  Body,
  Req,
  Get,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalePayment, User } from '@prisma/client';
import { ApiBearerAuth } from '@nestjs/swagger';
import { SalesListDto } from './dto/sales-list.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('sales')
@ApiBearerAuth('access-token')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(
    @Body() createSaleDto: CreateSaleDto,
    @Req() req: Request & { user: User },
  ) {
    const user: User = req.user;
    return this.salesService.create(createSaleDto, user);
  }

  @Put('payment/verify/:saleId')
  @RequirePermissions(P.SALE_VERIFY_PAYMENT)
  verifyPayment(@Param('saleId') saleId: string) {
    return this.salesService.verifyPayment(saleId);
  }

  @Put('payment/:saleId')
  @RequirePermissions(P.SALE_UPDATE_PAYMENTS)
  updatePayments(
    @Param('saleId') saleId: string,
    @Body() payload: SalePayment[],
  ) {
    return this.salesService.updatePayments(saleId, payload);
  }

  @Put('revert/:packageId')
  @RequirePermissions(P.PACKAGE_UPDATE)
  revertPackageToDeposit(
    @Param('packageId') packageId: string,
    @Req() req: Request & { user: User },
  ) {
    return this.salesService.revertPackageToDeposit(packageId, req.user);
  }

  @Get()
  @RequirePermissions(P.SALE_GET)
  findAll(@Query() params: SalesListDto) {
    return this.salesService.findAll(params);
  }

  @Get('/orders')
  @RequirePermissions(P.SALE_GET, P.PACKAGE_UPDATE_STATE, P.PACKAGE_GET)
  getPendingOrders() {
    return this.salesService.getPendingOrders();
  }

  @Get(':id')
  @RequirePermissions(P.SALE_GET)
  findOne(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }
}
