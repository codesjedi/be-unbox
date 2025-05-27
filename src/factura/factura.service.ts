import { Injectable, NotFoundException } from '@nestjs/common';
import xmlgen from 'facturacionelectronicapy-xmlgen';
import xmlsign from 'facturacionelectronicapy-xmlsign';
import setapi from 'facturacionelectronicapy-setapi';
// import kude from 'facturacionelectronicapy-kude';
import { FacturaDto } from './dto/factura.dto';
import { FacturaRepository } from './factura.repository';

@Injectable()
export class FacturaService {
  constructor(private readonly facturaRepository: FacturaRepository) {}

  async findAll(fechaFrom?: Date, fechaTo?: Date) {
    return this.facturaRepository.findAll(fechaFrom, fechaTo);
  }

  async findOne(id: number) {
    const factura = await this.facturaRepository.findOne(id);
    if (!factura) {
      throw new NotFoundException(`Factura with ID ${id} not found`);
    }
    return factura;
  }

  async create(createFacturaDto: FacturaDto) {
    // Save factura in the database
    const savedFactura = await this.facturaRepository.create(createFacturaDto);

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

    const xmlSignFile = './cert.p12'; // Define path to cert file
    const xmlSignPassword = ''; // Define cert password
    const setApiEnv = 'test'; // Or 'prod'

    // 1. Generate XML
    const generatedXml = await xmlgen.generateXMLDE(
      xmlgenParams,
      createFacturaDto,
    );

    // 2. Sign XML
    const signedXml = await xmlsign.signXML(
      generatedXml,
      xmlSignFile,
      xmlSignPassword,
    );

    // 3. Send to SET API (Recibe) using the saved factura's numeric id
    const setApiResponse = await setapi.recibe(
      savedFactura.id,
      signedXml,
      setApiEnv,
      xmlSignFile,
      xmlSignPassword,
    );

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
