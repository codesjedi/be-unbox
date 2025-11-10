import { Injectable } from '@nestjs/common';

import * as path from 'path';
import * as fs from 'fs';
import * as puppeteer from 'puppeteer';
import * as handlebars from 'handlebars';

import { invoiceXmlToJson } from './utils/invoice-xml-to-json';
import { KudeData } from './types/formatted-xml.type';
import { getKudeHtml } from './utils/get-kude-html';

@Injectable()
export class KudeService {
  private templatePath = path.resolve(
    __dirname,
    `../../assets/templates/kude-template.hbs`,
  );
  private creditTemplatePath = path.resolve(
    __dirname,
    `../../assets/templates/kude-template-credito.hbs`,
  );

  constructor() {}

  async generateKudeFromXml(
    xml: string,
    isCredit: boolean,
    currency: string,
  ): Promise<any> {
    await this.generateKude(await invoiceXmlToJson(xml), isCredit, currency);
    return {
      status: 200,
      message: 'KuDE generated successfully',
    };
  }

  chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const result: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      const chunk = array.slice(i, i + chunkSize);
      result.push(chunk);
    }
    return result;
  }

  async generateKude(data: KudeData, isCredit: boolean, currency: string) {
    const { items, ...rest } = data;
    const chunkItems = this.chunkArray(items, 5);

    if (!data.datosPago.gPaConEIni?.dDMoneTiPag)
      if (currency === 'USD')
        data.datosPago.gPaConEIni = {
          ...data.datosPago.gPaConEIni,
          dDMoneTiPag: 'Dólar Estadounidense',
        };
      else
        data.datosPago.gPaConEIni = {
          ...data.datosPago.gPaConEIni,
          dDMoneTiPag: 'Guarani',
        };

    const pages = [];
    const pageBreak =
      "<div style='break-after:page; page-break-after:always;'></div>";

    for (const [index, item] of chunkItems.entries()) {
      pages.push(
        this.generateHbsTemplate(
          {
            ...rest,
            items: item,
            page: index + 1,
            totalPages: chunkItems.length,
          },
          isCredit,
        ),
      );
    }

    const fullContent = pages.join(pageBreak);
    const kude = getKudeHtml(fullContent);
    const pdfBuffer = await this.htmlToPdfBuffer(kude);

    return pdfBuffer;
  }

  generateHbsTemplate(data: any, isCredit: boolean) {
    let templateSource = fs.readFileSync(this.templatePath, 'utf-8');
    if (isCredit)
      templateSource = fs.readFileSync(this.creditTemplatePath, 'utf-8');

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

  async saveBufferAsPdf(buffer: Buffer): Promise<string> {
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
    return pdfPath;
  }
}
