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

    // TODO: Hardcoded params for now, these should come from config or elsewhere
    const xmlgenParams = {}; // Define actual params for xmlgen
    const xmlSignFile = ''; // Define path to cert file
    const xmlSignPassword = ''; // Define cert password
    const setApiEnv = 'test'; // Or 'prod'
    const setApiCert = ''; // Define path to cert file for SET API
    const setApiKey = ''; // Define private key for SET API
    // const kudeJavaPath = ''; // Define path to java 8
    // const kudeUrlLogo = ''; // Define URL for logo in KUDE
    // const kudeAmbiente = 'test'; // Or 'prod'
    // const kudeDestFolder = ''; // Define destination folder for KUDE
    // const kudeSrcJasper = ''; // Define path to Jasper files for KUDE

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
      setApiCert,
      setApiKey,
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
