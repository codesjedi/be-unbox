import { Controller, Post, Body, Req, Get, Param, Put } from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { User } from '@prisma/client';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('sales')
@ApiBearerAuth('access-token')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(@Body() createSaleDto: CreateSaleDto, @Req() req: any) {
    const user: User = req.user;
    return this.salesService.create(createSaleDto, user);
  }

  @Put('payment/verify/:saleId')
  verifyPayment(@Param('saleId') saleId: string) {
    return this.salesService.verifyPayment(saleId);
  }

  @Get()
  findAll() {
    return this.salesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }
}
