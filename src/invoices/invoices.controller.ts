import { Controller, Get, Post, Body, Param, Query, Res } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { ApiTags, ApiBearerAuth, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { XMLGenParams } from './types/xmlgen-params.type';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { KudeService } from './kude.service';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { Response } from 'express';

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
  async checkStatus(@Param('lote') lote: string) {
    return this.invoicesService.checkStatus(lote);
  }

  @Get(':id/kude')
  async createKude(@Param('id') id: string, @Res() response: Response) {
    const pdfBuffer = (await this.invoicesService.generateKudeById(
      id,
    )) as Buffer;

    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="documento.pdf"',
      'Content-Length': pdfBuffer.length,
    });

    response.send(pdfBuffer);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  @Post()
  async create(@Body() payload: GenerateInvoiceDto, @Res() response: Response) {
    const pdfBuffer = (await this.invoicesService.create(payload)) as Buffer;

    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="documento.pdf"',
      'Content-Length': pdfBuffer.length,
    });

    response.send(pdfBuffer);
  }
}
