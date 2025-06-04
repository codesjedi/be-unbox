import { Injectable } from '@nestjs/common';
import { parseStringPromise } from 'xml2js';

import * as path from 'path';
import * as fs from 'fs';
import * as puppeteer from 'puppeteer';

@Injectable()
export class KudeService {
  private templatePath = path.resolve(
    __dirname,
    `../../assets/templates/kude-template.html`,
  );

  constructor() {}

  async generateKudeFromXml(xml: string): Promise<any> {
    const json = await parseStringPromise(xml, { explicitArray: false });

    const pdfBuffer = await this.generatePdfFromTemplate();
    this.saveBufferAsPdf(pdfBuffer);

    return json;

    const datos = json['rDE']?.['DE'];
    if (!datos) throw new Error('XML inválido: no se encontró el nodo DE');

    return { datos };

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
  }

  async generatePdfFromTemplate(): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.goto('file://' + this.templatePath, {
      waitUntil: 'networkidle0',
    });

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

    // Asegurarse de que la carpeta assets exista
    fs.mkdirSync(path.dirname(pdfPath), { recursive: true });

    // Guardar el buffer como archivo .pdf
    fs.writeFileSync(pdfPath, buffer);

    console.log(`Archivo PDF guardado en: ${pdfPath}`);
  }
}
