import { Injectable } from '@nestjs/common';
import { parseStringPromise } from 'xml2js';
import * as PdfPrinter from 'pdfmake';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class KudeService {
  private printer: PdfPrinter;

  constructor() {
    const fontDir = '../../assets/fonts';

    const fonts = {
      Roboto: {
        normal: path.resolve(__dirname, `${fontDir}/Roboto-Regular.ttf`),
        bold: path.resolve(__dirname, `${fontDir}/Roboto-Bold.ttf`),
        italics: path.resolve(__dirname, `${fontDir}/Roboto-Italic.ttf`),
        bolditalics: path.resolve(
          __dirname,
          `${fontDir}/Roboto-BoldItalic.ttf`,
        ),
      },
    };
    this.printer = new PdfPrinter(fonts);

    console.log(fonts);
  }

  async generateKudeFromXml(xml: string): Promise<any> {
    const json = await parseStringPromise(xml, { explicitArray: false });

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

    const docDefinition = {
      content: [
        {
          text: 'KUDE - Comprobante Electrónico',
          style: 'header',
          alignment: 'center',
        },
        { text: `\nDatos del Emisor`, style: 'subheader' },
        { text: `RUC: ${emisor.rucEm}` },
        { text: `Razón Social: ${emisor.dNomEmi}` },
        { text: `Dirección: ${emisor.dDirEmi}` },

        { text: `\nDatos del Receptor`, style: 'subheader' },
        { text: `Nombre: ${receptor?.dNomRec || 'Consumidor Final'}` },
        { text: `CI/RUC: ${receptor?.dRucRec || '---'}` },

        { text: `\nDetalle de Ítems`, style: 'subheader' },
        {
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto', 'auto', 'auto'],
            body: [
              ['Código', 'Descripción', 'Cantidad', 'Precio Unit.', 'Total'],
              ...items.map((item: any) => [
                item?.dCodInt || '',
                item?.dDesProSer || '',
                item?.dCantPro || '',
                item?.dPUniPro || '',
                item?.dTotOpeItem || '',
              ]),
            ],
          },
          layout: 'lightHorizontalLines',
        },

        { text: `\nTotales`, style: 'subheader' },
        {
          text: `Total General: Gs. ${totales?.dTotGral || '0'}`,
          style: 'total',
        },

        { text: `\nDatos del Timbrado`, style: 'subheader' },
        { text: `Número: ${timbrado?.dNumTim}` },
        { text: `Fecha de Inicio: ${timbrado?.dFeIniT}` },
      ],
      styles: {
        header: { fontSize: 18, bold: true },
        subheader: { fontSize: 14, bold: true, margin: [0, 10, 0, 4] },
        total: { fontSize: 13, bold: true, margin: [0, 6, 0, 0] },
      },
      defaultStyle: {
        font: 'Roboto',
        fontSize: 10,
      },
    };

    const pdfDoc = this.printer.createPdfKitDocument(docDefinition);
    const chunks: Buffer[] = [];

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      pdfDoc.on('data', (chunk) => chunks.push(chunk));
      pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
      pdfDoc.end();
    });

    this.saveBufferAsPdf(buffer);

    return buffer;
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
