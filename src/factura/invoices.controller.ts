import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { JwtGuard } from '../auth/guard/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { FacturaDto } from './dto/invoice.dto';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { KudeService } from './kude.service';

class GenerateKudeDto {
  @ApiProperty()
  xml: string;
}

@ApiTags('Invoices')
@ApiBearerAuth('access-token')
@Controller('invoices')
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
    private readonly kudeService: KudeService,
  ) {}

  @Get()
  @ApiQuery({
    name: 'dateFrom',
    required: false,
    type: String,
    description: 'Filter by start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'dateTo',
    required: false,
    type: String,
    description: 'Filter by end date (YYYY-MM-DD)',
  })
  async findAll(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const fromDate = dateFrom ? new Date(dateFrom) : undefined;
    const toDate = dateTo ? new Date(dateTo) : undefined;
    return this.invoicesService.findAll(fromDate, toDate);
  }

  @Get('status/:lote')
  async checkStatus(@Param('lote', ParseIntPipe) lote: number) {
    return this.invoicesService.checkStatus(lote);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.invoicesService.findOne(id);
  }

  @Post()
  async create(@Body() createFacturaDto: FacturaDto) {
    return this.invoicesService.create(createFacturaDto);
  }

  @Post('kude')
  @IsPublicApi()
  @ApiBearerAuth('')
  async createKude(@Body() payload: GenerateKudeDto) {
    return this.kudeService.generateKudeFromXml(payload.xml);
  }
}
