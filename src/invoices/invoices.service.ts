import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InvoicesRepository } from './invoices.repository';
import { join } from 'path';

import xmlgen from 'facturacionelectronicapy-xmlgen';
import xmlsign from 'facturacionelectronicapy-xmlsign';
import qrgen from 'facturacionelectronicapy-qrgen';
import setApi from 'facturacionelectronicapy-setapi';

import { XMLGenParams } from './types/xmlgen-params.type';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { UserBillingService } from 'src/user-billing/user-billing.service';
import { PackagesService } from 'src/packages/packages.service';
import { formatQueryRuc } from './utils/format-query-ruc';
import { xmlgenParams } from './data/xmlgen-params';
import {
  Delivery,
  DocumentType,
  EmailFlowType,
  EmailTriggerSource,
  InvoiceCurrencies,
  InvoiceStates,
  Package,
  Sale,
  SaleExtraItem,
  User,
  UserBillingData,
} from '@prisma/client';
import { ResponseCode } from './types/query-ruc-response.type';
import { getXmlgenPayload } from './utils/generate-xmlgen-payload';
import { SaleExtraItemsService } from 'src/sale-extra-items/sale-extra-items.service';
import { DeliveriesService } from 'src/deliveries/deliveries.service';
import { formatRecibeLote } from './utils/format-recibe-lote';

import { invoiceXmlToJson } from './utils/invoice-xml-to-json';
import { KudeService } from './kude.service';
import formatInvoiceStatus from './utils/format-invoice-status';
import { InvoicesListDto } from './dto/invoices-list.dto';
import { InvoiceNumberingService } from './invoices-numbering.service';
import { MailService } from 'src/mail/mail.service';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class InvoicesService {
  private readonly certPath = process.env.CERTIFICATE_PATH
    ? join(process.cwd(), process.env.CERTIFICATE_PATH)
    : join(process.cwd(), 'cert.p12');
  private readonly env = process.env.SET_API_ENV as 'test' | 'prod';
  private readonly xmlSignPassword = process.env.XML_SIGN_PASSWORD;
  private readonly csc = process.env.SET_CSC;
  private readonly cscId = process.env.SET_CSC_ID;

  constructor(
    private invoicesRepository: InvoicesRepository,
    private billingService: UserBillingService,
    private packagesService: PackagesService,
    private extraItemsService: SaleExtraItemsService,
    private deliveriesService: DeliveriesService,
    private kudeService: KudeService,
    private numberingService: InvoiceNumberingService,
    private mailService: MailService,
    private prisma: PrismaService,
  ) {}

  async findAll(params: InvoicesListDto) {
    return this.invoicesRepository.findAll(params);
  }

  async findOne(id: string) {
    const factura = await this.invoicesRepository.findOne(id);
    if (!factura) {
      throw new NotFoundException(`Factura with ID ${id} not found`);
    }
    return factura;
  }

  async checkStatus(lote: string) {
    const response = await setApi.consultaLote(
      1,
      lote as any,
      this.env,
      this.certPath,
      this.xmlSignPassword,
    );

    const formatted = formatInvoiceStatus(response);

    return this.invoicesRepository.updateByLote(lote, {
      status: formatted.approved
        ? InvoiceStates.APPROVED
        : InvoiceStates.REJECTED,
      statusCode: formatted.statusCode,
      statusMessage: formatted.statusMessage,
    });
  }

  async queryRuc(ruc: string) {
    ruc = ruc.includes('-') ? ruc.split('-')[0] : ruc;
    ruc = ruc.replace(/\./g, '');

    const response = await setApi.consultaRUC(
      1,
      ruc,
      this.env,
      this.certPath,
      this.xmlSignPassword,
    );

    const data = formatQueryRuc(response);

    if (data.code !== ResponseCode.SUCCESS)
      throw new NotFoundException(
        `The provided RUC (${ruc}) does not exist in DNIT-SET database`,
      );

    return data;
  }

  checkPackages(
    packages: ({
      salePackages: { sale: Sale }[];
    } & Package)[],
  ) {
    if (!packages.length) return true;
    return !packages.some((pkg) => {
      return pkg.salePackages.length <= 0 || !!pkg.invoiceId;
    });
  }

  checkDeliveries(deliveries: Delivery[]) {
    if (!deliveries.length) return true;
    return deliveries.some((delivery) => !!!delivery.invoiceId);
  }

  checkExtraItems(extraItems: SaleExtraItem[]) {
    if (!extraItems.length) return true;
    return extraItems.some((item) => !!!item.invoiceId);
  }

  async create(payload: GenerateInvoiceDto, createdBy: User) {
    if (
      !payload.packages.length &&
      !payload.deliveries.length &&
      !payload.extraItems.length
    )
      throw new BadRequestException('No items provided');

    const billing = await this.billingService.findOne(payload.billingId);

    // Check if document exists in SET database
    const document =
      billing.documentType === DocumentType.RUC
        ? billing.document.split('-')[0]
        : billing.document;

    await this.queryRuc(document);

    // Get next invoice number
    const nextNumber = await this.numberingService.getNextInvoiceNumber(
      xmlgenParams.timbradoNumero,
      '001',
      '001',
    );

    const packages = await this.packagesService.findMany(payload.packages);

    const packagesAvailable = this.checkPackages([...packages]);
    if (!packagesAvailable)
      throw new BadRequestException(
        "Some packages haven't been sold yet or are already billed",
      );

    const extraItems = await this.extraItemsService.findMany(
      payload.extraItems,
    );
    const extraItemsAvailable = this.checkExtraItems(extraItems);
    if (!extraItemsAvailable)
      throw new BadRequestException('Some extra-items are already billed');

    const deliveries = await this.deliveriesService.findMany(
      payload.deliveries,
    );
    const deliveriesAvailable = this.checkDeliveries(deliveries);
    if (!deliveriesAvailable)
      throw new BadRequestException('Some deliveries are already billed');

    const xmlgenPayload = getXmlgenPayload(
      nextNumber,
      payload.date,
      payload.currency,
      payload.exchange,
      billing,
      packages,
      extraItems,
      deliveries,
      payload.isCredit,
      payload.dueDays,
      payload.exoneratedIva,
    );

    if (!xmlgenPayload.items.length)
      throw new BadRequestException('No items provided');

    const invoiceResult = await this.generateInvoice(
      document,
      payload.currency,
      billing,
      xmlgenPayload,
      nextNumber,
      {
        packages,
        extraItems,
        deliveries,
      },
    );

    if (!invoiceResult) {
      throw new InternalServerErrorException('Failed to generate invoice');
    }

    const kudePath = await this.kudeService.saveBufferAsPdf(
      invoiceResult.pdfBuffer,
    );

    const user = await this.prisma.user.findUnique({
      where: { id: billing.userId },
      select: { active: true },
    });

    if (user && user.active) {
      await this.mailService.sendMail(billing.email, 'invoice', createdBy, {
        pdfFilePath: kudePath,
        pdfFileName: `factura-unbox-${nextNumber}.pdf`,
        userId: billing.userId,
        invoiceId: invoiceResult.invoiceId,
        flowType: EmailFlowType.INVOICE,
        triggerSource: EmailTriggerSource.API,
      });
    } else {
      Logger.warn(
        `Invoice email not sent for billing ${billing.id}: User ${billing.userId} is inactive`,
      );
    }

    return invoiceResult.pdfBuffer;
  }

  async generateInvoice(
    document,
    currency: string,
    billing: UserBillingData,
    payload: XMLGenParams,
    invoiceNumber: number,
    itemsDetail: {
      packages: Package[];
      extraItems: SaleExtraItem[];
      deliveries: Delivery[];
    },
  ) {
    const xml = await xmlgen.generateXMLDE(xmlgenParams, payload);

    const signedXml = await xmlsign.signXML(
      xml,
      this.certPath,
      this.xmlSignPassword,
      true,
    );

    const xmlWithQr = await qrgen.generateQR(
      signedXml,
      this.cscId,
      this.csc,
      this.env,
    );

    const response = await setApi.recibeLote(
      invoiceNumber,
      [xmlWithQr],
      this.env,
      this.certPath,
      this.xmlSignPassword,
    );

    const formattedResponse = formatRecibeLote(response);

    if (!formattedResponse.success) {
      Logger.error(
        `Failet to emit invoice number ${invoiceNumber}: ${formattedResponse.responseCode} - ${formattedResponse.message}`,
      );
      return null;
    }

    const formattedXML = await invoiceXmlToJson(xmlWithQr);

    const invoice = await this.invoicesRepository.create({
      document,
      companyName: billing.companyName,
      userId: billing.userId,
      currency: currency as InvoiceCurrencies,
      timbrado: xmlgenParams.timbradoNumero,
      number: invoiceNumber,
      lote: formattedResponse.lote,
      xml: xmlWithQr,
      xmlgenParams: payload,
      status: formattedResponse.success
        ? InvoiceStates.PROCESSING
        : InvoiceStates.ERRORED,
      cdc: formattedXML.cdc,
      subExenta: parseFloat(formattedXML.totales.dSubExe),
      subIva10: parseFloat(formattedXML.totales.dSub10),
      total: parseFloat(formattedXML.totales.dTotOpe),
      totalIva: parseFloat(formattedXML.totales.dTotIVA),
    });

    await this.packagesService.linkToInvoice(
      itemsDetail.packages.map((item) => item.id),
      invoice.id,
    );
    await this.deliveriesService.linkToInvoice(
      itemsDetail.deliveries.map((item) => item.id),
      invoice.id,
    );
    await this.extraItemsService.linkToInvoice(
      itemsDetail.extraItems.map((item) => item.id),
      invoice.id,
    );

    const isCredit = (invoice.xmlgenParams as any)?.condicion?.tipo === 2;

    const kudeBuffer = await this.kudeService.generateKude(
      formattedXML,
      isCredit,
      invoice.currency,
    );
    // const pdfPath = await this.kudeService.saveBufferAsPdf(kudeBuffer);

    return {
      invoiceId: invoice.id,
      pdfBuffer: kudeBuffer,
    };
  }

  async cancelInvoice(id: string) {
    const invoice = await this.invoicesRepository.findOne(id);

    const xml = await xmlgen.generateXMLEventoCancelacion(1, xmlgenParams, {
      ...(invoice.xmlgenParams as object),
      cdc: invoice.cdc.replace(/ /g, ''),
      motivo: 'Datos de facturacion incorrectos',
    });

    const signedXml = await xmlsign.signXMLEvento(
      xml,
      this.certPath,
      this.xmlSignPassword,
      true,
    );

    const sifenResponse = await setApi.evento(
      1,
      signedXml,
      this.env,
      this.certPath,
      this.xmlSignPassword,
    );

    this.invoicesRepository.cancel(id);

    console.log(
      `Invoice ${id} cancelation response: `,
      JSON.stringify(sifenResponse),
    );

    return sifenResponse;
  }

  async generateKudeById(id: string) {
    const invoice = await this.invoicesRepository.findOne(id);
    const formattedXML = await invoiceXmlToJson(invoice.xml);

    const isCredit = (invoice.xmlgenParams as any)?.condicion?.tipo === 2;

    return this.kudeService.generateKude(
      formattedXML,
      isCredit,
      invoice.currency,
    );
  }
}
