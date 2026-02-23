import { parseStringPromise } from 'xml2js';
import { generateBase64Image } from './generate-base64-image';
import { KudeData } from '../types/formatted-xml.type';

function formatAmountByCurrency(
  value: string | number | null | undefined,
  currencyCode: string,
): string {
  const numericValue = Number(value ?? 0);

  if (!Number.isFinite(numericValue)) return '0';

  if (currencyCode === 'PYG') return Math.round(numericValue).toString();

  return numericValue.toFixed(2);
}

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

  const timbrado = datos['gTimb'];
  if (!timbrado) throw new Error('XML inválido: no se encontró el nodo gTimb');

  const _fecha: string = datosOperacion.dFeEmiDE.split('T');
  const fechaEmision = `${_fecha[0]} ${_fecha[1]}`;
  const datosPago = documentoElectronico['gCamCond'];
  const currencyCode =
    datosOperacion?.gOpeCom?.cMoneOpe ?? datosPago?.gPaConEIni?.cMoneTiPag;
  const cdc = datos['$']['Id'].match(/.{1,4}/g).join(' ');
  const base64Qr = await generateBase64Image(qrUrl);

  const formattedItems = items.map((item: any) => {
    const discountValue =
      Number(item.gValorItem.gValorRestaItem.dDescGloItem) +
      Number(item.gValorItem.gValorRestaItem.dDescItem);
    const formattedUnitPrice = formatAmountByCurrency(
      item.gValorItem.dPUniProSer,
      currencyCode,
    );
    const formattedDiscount = formatAmountByCurrency(discountValue, currencyCode);

    if (item.gCamIVA.iAfecIVA === '3') {
      return {
        ...item,
        gDescuento: formattedDiscount,
        gValorItem: {
          ...item.gValorItem,
          dPUniProSer: formattedUnitPrice,
        },
        gCamIVA: {
          ...item.gCamIVA,
          dBasExe: formatAmountByCurrency(
            item.gValorItem.gValorRestaItem.dTotOpeItem,
            currencyCode,
          ),
          dBasGravIVA: formatAmountByCurrency(0, currencyCode),
          dSub10: formatAmountByCurrency(0, currencyCode),
        },
      };
    }

    return {
      ...item,
      gDescuento: formattedDiscount,
      gValorItem: {
        ...item.gValorItem,
        dPUniProSer: formattedUnitPrice,
      },
      gCamIVA: {
        ...item.gCamIVA,
        dBasExe: formatAmountByCurrency(item.gCamIVA.dBasExe, currencyCode),
        dBasGravIVA: formatAmountByCurrency(
          item.gCamIVA.dBasGravIVA,
          currencyCode,
        ),
        dSub10: formatAmountByCurrency(
          Number(item.gValorItem.dTotBruOpeItem) - Number(item.gCamIVA.dBasExe),
          currencyCode,
        ),
      },
    };
  });

  const formattedTotales = {
    ...totales,
    dSubExe: formatAmountByCurrency(totales.dSubExe, currencyCode),
    dSub10: formatAmountByCurrency(totales.dSub10, currencyCode),
    dTotOpe: formatAmountByCurrency(totales.dTotOpe, currencyCode),
    dIVA5: formatAmountByCurrency(totales.dIVA5, currencyCode),
    dIVA10: formatAmountByCurrency(totales.dIVA10, currencyCode),
    dTotIVA: formatAmountByCurrency(totales.dTotIVA, currencyCode),
  };

  return {
    cdc,
    fechaEmision,
    emisor,
    timbrado,
    receptor,
    datosPago,
    totales: formattedTotales,
    base64Qr,
    items: formattedItems,
  };
}
