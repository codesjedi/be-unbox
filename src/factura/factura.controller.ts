import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { FacturaService } from './factura.service';
import { JwtGuard } from '../auth/guard/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { FacturaDto } from './dto/factura.dto';

@ApiTags('factura')
@ApiBearerAuth('access-token')
@UseGuards(JwtGuard)
@Controller('factura')
export class FacturaController {
  constructor(private readonly facturaService: FacturaService) {}

  @Get()
  @ApiQuery({
    name: 'fechaFrom',
    required: false,
    type: String,
    description: 'Filter by start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'fechaTo',
    required: false,
    type: String,
    description: 'Filter by end date (YYYY-MM-DD)',
  })
  async findAll(
    @Query('fechaFrom') fechaFrom?: string,
    @Query('fechaTo') fechaTo?: string,
  ) {
    const fromDate = fechaFrom ? new Date(fechaFrom) : undefined;
    const toDate = fechaTo ? new Date(fechaTo) : undefined;
    return this.facturaService.findAll(fromDate, toDate);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.facturaService.findOne(id);
  }

  @Post()
  async create(@Body() createFacturaDto: FacturaDto) {
    return this.facturaService.create(createFacturaDto);
  }
}
