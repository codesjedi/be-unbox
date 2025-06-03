import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import xmlgen from 'facturacionelectronicapy-xmlgen';
import xmlsign from 'facturacionelectronicapy-xmlsign';
import setapi from 'facturacionelectronicapy-setapi';
// import kude from 'facturacionelectronicapy-kude';

import { FacturaDto } from './dto/invoice.dto';
import { InvoicesRepository } from './invoices.repository';
import { Invoice } from '@prisma/client';
import * as fs from 'fs';

@Injectable()
export class InvoicesService {
  private readonly certPath = './cert.p12';

  constructor(private readonly invoicesRepository: InvoicesRepository) {}

  async findAll(fechaFrom?: Date, fechaTo?: Date) {
    return this.invoicesRepository.findAll(fechaFrom, fechaTo);
  }

  async findOne(id: number) {
    const factura = await this.invoicesRepository.findOne(id);
    if (!factura) {
      throw new NotFoundException(`Factura with ID ${id} not found`);
    }
    return factura;
  }

  async create(createFacturaDto: FacturaDto) {
    let savedFactura: Invoice;
    try {
      savedFactura = await this.invoicesRepository.create(createFacturaDto);
    } catch (error) {
      console.error('Error saving factura', error);
      throw new BadRequestException(
        `Error saving factura: ${error.message}`,
        error.message,
      );
    }

    const xmlgenParams = {
      version: 150,
      ruc: '80154065-8',
      razonSocial:
        'DE generado en ambiente de prueba - sin valor comercial ni fiscal',
      nombreFantasia: 'UNBOX',
      actividadesEconomicas: [
        {
          codigo: '53100',
          descripcion: 'CORREO',
        },
        {
          codigo: '46699',
          descripcion: 'COMERCIO AL POR MAYOR DE OTROS PRODUCTOS N.C.P.',
        },
      ],
      timbradoNumero: '18044492',
      timbradoFecha: '2025-05-21',
      tipoContribuyente: 2,
      tipoRegimen: 8,
      establecimientos: [
        {
          codigo: '001',
          direccion: 'RIO ACARAY',
          numeroCasa: '1277',
          complementoDireccion1: 'SANTA LUCIA',
          complementoDireccion2: '',
          departamento: 1,
          departamentoDescripcion: 'CAPITAL',
          distrito: 1,
          distritoDescripcion: 'ASUNCION',
          ciudad: 1,
          ciudadDescripcion: 'ASUNCION',
          telefono: '(0981)163399',
          email: 'storcida@unbox.com.py',
          denominacion: 'Sucursal 1',
        },
      ],
    };

    let cert: string;
    try {
      cert = fs.readFileSync(this.certPath, 'utf8');
      console.log('cert', cert);
    } catch (error) {
      console.error('Error loading cert file', error);
      throw new BadRequestException(
        `Error loading cert file: ${error.message}`,
        error.message,
      );
    }

    const xmlSignPassword = process.env.XML_SIGN_PASSWORD; // Define cert password
    const setApiEnv = process.env.SET_API_ENV as 'test' | 'prod'; // Or 'prod'

    if (!xmlSignPassword) {
      throw new BadRequestException(
        'XML_SIGN_PASSWORD environment variable not set',
      );
    }

    if (!setApiEnv) {
      throw new BadRequestException('SET_API_ENV environment variable not set');
    }

    // 1. Generate XML
    let generatedXml: string;
    try {
      generatedXml = await xmlgen.generateXMLDE(xmlgenParams, createFacturaDto);
    } catch (error) {
      console.error('Error generating XML', error);
      throw new BadRequestException(
        `Error generating XML: ${error.message}`,
        error.message,
      );
    }
    console.log('generatedXml', generatedXml);

    // 2. Sign XML
    let signedXml: string;
    try {
      signedXml = await xmlsign.signXML(
        generatedXml,
        this.certPath,
        xmlSignPassword,
        true,
      );
    } catch (error) {
      console.error('Error signing XML', error);
      throw new BadRequestException(
        `Error signing XML: ${error.message}`,
        error.message,
      );
    }

    // 3. Send to SET API (Recibe) using the saved factura's numeric id
    let setApiResponse: any;
    try {
      setApiResponse = await setapi.recibe(
        savedFactura.id,
        signedXml,
        setApiEnv,
        this.certPath,
        xmlSignPassword,
      );
    } catch (error) {
      console.error('Error sending to SET API', error);
      throw new BadRequestException(
        `Error sending to SET API: ${error.message}`,
        error.message,
      );
    }

    // 4. Generate KUDE
    // const kudeResult = await kude.generateKUDE(
    //   kudeJavaPath,
    //   signedXml,
    //   kudeUrlLogo,
    //   kudeAmbiente,
    // );

    return {
      factura: savedFactura,
      setApiResponse,
      // kudeResult,
    };
  }
}
