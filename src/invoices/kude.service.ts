import { Injectable } from '@nestjs/common';
import { parseStringPromise } from 'xml2js';

import * as path from 'path';
import * as fs from 'fs';
import * as puppeteer from 'puppeteer';
import * as handlebars from 'handlebars';
import * as QRCode from 'qrcode';

@Injectable()
export class KudeService {
  private templatePath = path.resolve(
    __dirname,
    `../../assets/templates/kude-template.hbs`,
  );

  constructor() {}

  async generateKudeFromXml(xml: string): Promise<any> {
    const json = await parseStringPromise(xml, { explicitArray: false });

    const datos = json['rDE']?.['DE'];
    if (!datos) throw new Error('XML inválido: no se encontró el nodo DE');

    const qrUrl = json['rDE']?.['gCamFuFD']?.['dCarQR'];
    if (!qrUrl) throw new Error('XML inválido: no se encontró el nodo dCarQR');

    const datosOperacion = datos['gDatGralOpe'];
    if (!datosOperacion)
      throw new Error('XML inválido: no se encontró el nodo gDatOpe');

    const emisor = datosOperacion['gEmis'];
    if (!emisor) throw new Error('XML inválido: no se encontró el nodo gEmis');
    const receptor = datosOperacion['gDatRec'];
    if (!receptor)
      throw new Error('XML inválido: no se encontró el nodo gDatRec');

    const documentoElectronico = datos['gDtipDE'];
    if (!documentoElectronico)
      throw new Error('XML inválido: no se encontró el nodo gDtipDE');

    const items = Array.isArray(documentoElectronico['gCamItem'])
      ? documentoElectronico['gCamItem']
      : [documentoElectronico['gCamItem']];

    const totales = datos['gTotSub'];
    if (!totales)
      throw new Error('XML inválido: no se encontró el nodo gTotSub');

    const timbrado = datos['gTimb'];
    if (!timbrado)
      throw new Error('XML inválido: no se encontró el nodo gTimb');

    const _fecha: string = datosOperacion.dFeEmiDE.split('T');
    const fechaEmision = `${_fecha[0]} ${_fecha[1]}`;
    const datosPago = documentoElectronico['gCamCond'];
    const cdc = datos['$']['Id'].match(/.{1,4}/g).join(' ');
    const base64Qr = await this.generateQrBase64(qrUrl);

    const formattedItems = items.map((item: any) => {
      return {
        ...item,
        gCamIVA: {
          ...item.gCamIVA,
          dBasExe: Number(item.gCamIVA.dBasExe).toFixed(0),
          dBasGravIVA: Number(item.gCamIVA.dBasGravIVA).toFixed(0),
          dSub10: (
            Number(item.gValorItem.dTotBruOpeItem) -
            Number(item.gCamIVA.dBasExe)
          ).toFixed(0),
        },
      };
    });

    const html = this.generateHbsTemplate({
      base64Qr,
      cdc,
      emisor,
      timbrado,
      fechaEmision,
      receptor,
      datosPago,
      totales,
      items: formattedItems,
    });

    const pdfBuffer = await this.htmlToPdfBuffer(html);
    this.saveBufferAsPdf(pdfBuffer);
  }

  generateHbsTemplate(data: any) {
    const templateSource = fs.readFileSync(this.templatePath, 'utf-8');
    const template = handlebars.compile(templateSource);

    return template(data);
  }

  async htmlToPdfBuffer(html: string): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
    });

    await browser.close();
    return pdfBuffer as Buffer;
  }

  async saveBufferAsPdf(buffer: Buffer): Promise<void> {
    const pdfPath = path.join(
      __dirname,
      '..',
      '..',
      'assets',
      'pdfs',
      `kude-${Date.now()}.pdf`,
    );

    fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
    fs.writeFileSync(pdfPath, buffer);

    console.log(`Archivo PDF guardado en: ${pdfPath}`);
  }

  async generateQrBase64(qrUrl: string): Promise<string> {
    try {
      const qrBase64 = await QRCode.toDataURL(qrUrl, {
        errorCorrectionLevel: 'H',
        type: 'image/webp',
        width: 200,
        margin: 1,
      });
      return qrBase64;
    } catch (err) {
      console.error('Error generando QR:', err);
      throw err;
    }
  }
}
