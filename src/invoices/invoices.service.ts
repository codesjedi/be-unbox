import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InvoicesRepository } from './invoices.repository';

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
  Invoice,
  InvoiceStates,
  Package,
  Sale,
  SaleExtraItem,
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

@Injectable()
export class InvoicesService {
  private readonly certPath = './cert.p12';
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
      Number(lote),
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

  async create(payload: GenerateInvoiceDto) {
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

    // Save Invoice in db
    // ? Keep invoiceNumber as autoincrement? What if the invoice is rejected?
    const invoice = await this.invoicesRepository.create({
      document,
      companyName: billing.companyName,
      timbrado: xmlgenParams.timbradoNumero,
      userId: billing.userId,
    });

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
      invoice.number,
      billing,
      packages,
      extraItems,
      deliveries,
    );

    if (!xmlgenPayload.items.length)
      throw new BadRequestException('No items provided');

    return this.generateInvoice(xmlgenPayload, invoice, {
      packages,
      extraItems,
      deliveries,
    });
  }

  async generateInvoice(
    payload: XMLGenParams,
    invoice: Invoice,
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
      invoice.number,
      [xmlWithQr],
      this.env,
      this.certPath,
      this.xmlSignPassword,
    );

    console.log('\n RECIBE LOTE', JSON.stringify(response), '\n');

    const formattedResponse = formatRecibeLote(response);
    if (!formattedResponse.success) {
      this.invoicesRepository.update(invoice.id, {
        status: InvoiceStates.ERRORED,
      });
      throw new Error(`Invoice Failed: ${formattedResponse.message}`);
    }

    const formattedXML = await invoiceXmlToJson(xmlWithQr);

    await this.invoicesRepository.update(invoice.id, {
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

    return this.kudeService.generateKude(formattedXML);
  }

  async generateKudeById(id: string) {
    const invoice = await this.invoicesRepository.findOne(id);
    const formattedXML = await invoiceXmlToJson(invoice.xml);
    return this.kudeService.generateKude(formattedXML);
  }
}
