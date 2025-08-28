import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Res,
  Delete,
  Req,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { Response } from 'express';
import { InvoicesListDto } from './dto/invoices-list.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { KudeService } from './kude.service';
import { MailService } from 'src/mail/mail.service';
import { User } from '@prisma/client';

@ApiTags('Invoices')
@ApiBearerAuth('access-token')
@Controller('invoices')
export class InvoicesController {
  constructor(
    private invoicesService: InvoicesService,
    private kudeService: KudeService,
    private mailService: MailService,
  ) {}

  @Get()
  @RequirePermissions(P.INVOICE_GET)
  async findAll(@Query() params: InvoicesListDto) {
    return this.invoicesService.findAll(params);
  }

  @Get('status/:lote')
  @RequirePermissions(P.SIFEN_GET_STATUS)
  async checkStatus(@Param('lote') lote: string) {
    return this.invoicesService.checkStatus(lote);
  }

  @Get('ruc/:ruc')
  @RequirePermissions(P.SIFEN_CHECK_RUC)
  async consultaRuc(@Param('ruc') ruc: string) {
    return this.invoicesService.queryRuc(ruc);
  }

  @Get(':id/kude')
  @RequirePermissions(P.INVOICE_GENERATE_KUDE)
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
  @RequirePermissions(P.INVOICE_GET)
  async findOne(@Param('id') id: string) {
    return this.invoicesService.findOne(id);
  }

  @Post()
  @RequirePermissions(P.INVOICE_CREATE)
  async create(
    @Body() payload: GenerateInvoiceDto,
    @Res() response: Response,
    @Req() request: { user: User },
  ) {
    const pdfBuffer = (await this.invoicesService.create(
      payload,
      request.user,
    )) as Buffer;

    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="documento.pdf"',
      'Content-Length': pdfBuffer.length,
    });

    response.send(pdfBuffer);
  }

  @Delete(':id')
  @RequirePermissions(P.INVOICE_CREATE)
  async cancelInvoice(@Param('id') id: string) {
    return this.invoicesService.cancelInvoice(id);
  }
}
