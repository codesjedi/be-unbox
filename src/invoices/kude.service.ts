import { Injectable } from '@nestjs/common';

import * as path from 'path';
import * as fs from 'fs';
import * as puppeteer from 'puppeteer';
import * as handlebars from 'handlebars';

import { invoiceXmlToJson } from './utils/invoice-xml-to-json';

@Injectable()
export class KudeService {
  private templatePath = path.resolve(
    __dirname,
    `../../assets/templates/kude-template.hbs`,
  );

  constructor() {}

  async generateKudeFromXml(xml: string): Promise<any> {
    await this.generateKude(await invoiceXmlToJson(xml));
    return {
      status: 200,
      message: 'KuDE generated successfully',
    };
  }

  async generateKude(data: any) {
    const html = this.generateHbsTemplate(data);

    const pdfBuffer = await this.htmlToPdfBuffer(html);
    this.saveBufferAsPdf(pdfBuffer);
    return pdfBuffer;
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
}
