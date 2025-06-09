import { Controller, Get, Post, Body, Param, Query, Res } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { ApiTags, ApiBearerAuth, ApiQuery, ApiProperty } from '@nestjs/swagger';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { Response } from 'express';
import { InvoicesListDto } from './dto/invoices-list.dto';

class GenerateKudeDto {
  @ApiProperty()
  xml: string;
}

@ApiTags('Invoices')
@ApiBearerAuth('access-token')
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  async findAll(@Query() params: InvoicesListDto) {
    return this.invoicesService.findAll(params);
  }

  @Get('status/:lote')
  async checkStatus(@Param('lote') lote: string) {
    return this.invoicesService.checkStatus(lote);
  }

  @Get('ruc/:ruc')
  async consultaRuc(@Param('ruc') ruc: string) {
    return this.invoicesService.queryRuc(ruc);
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
