import { parseStringPromise } from 'xml2js';
import { generateBase64Image } from './generate-base64-image';
import { KudeData } from '../types/formatted-xml.type';

export async function invoiceXmlToJson(signedXml: string): Promise<KudeData> {
  const json = await parseStringPromise(signedXml, { explicitArray: false });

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
  if (!totales) throw new Error('XML inválido: no se encontró el nodo gTotSub');

  console.log(JSON.stringify(datos))

  const timbrado = datos['gTimb'];
  if (!timbrado) throw new Error('XML inválido: no se encontró el nodo gTimb');

  const _fecha: string = datosOperacion.dFeEmiDE.split('T');
  const fechaEmision = `${_fecha[0]} ${_fecha[1]}`;
  const datosPago = documentoElectronico['gCamCond'];
  const cdc = datos['$']['Id'].match(/.{1,4}/g).join(' ');
  const base64Qr = await generateBase64Image(qrUrl);

  const formattedItems = items.map((item: any) => {
    if (item.gCamIVA.iAfecIVA === '3') {
      return {
        ...item,
        gDescuento: (
          Number(item.gValorItem.gValorRestaItem.dDescGloItem) +
          Number(item.gValorItem.gValorRestaItem.dDescItem)
        ).toFixed(2),
        gCamIVA: {
          ...item.gCamIVA,
          dBasExe: Number(item.gValorItem.gValorRestaItem.dTotOpeItem).toFixed(
            2,
          ),
          dBasGravIVA: 0,
          dSub10: 0,
        },
      };
    }

    return {
      ...item,
      gCamIVA: {
        ...item.gCamIVA,
        dBasExe: Number(item.gCamIVA.dBasExe).toFixed(2),
        dBasGravIVA: Number(item.gCamIVA.dBasGravIVA).toFixed(2),
        dSub10: (
          Number(item.gValorItem.dTotBruOpeItem) - Number(item.gCamIVA.dBasExe)
        ).toFixed(2),
      },
    };
  });

  return {
    cdc,
    fechaEmision,
    emisor,
    timbrado,
    receptor,
    datosPago,
    totales,
    base64Qr,
    items: formattedItems,
  };
}
