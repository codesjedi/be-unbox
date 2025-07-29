import {
  Delivery,
  Package,
  Sale,
  SaleExtraItem,
  SalePackage,
  UserBillingData,
} from '@prisma/client';
import { formatInTimeZone } from 'date-fns-tz';

const defaultData = {
  tipoDocumento: 1,
  establecimiento: '001',
  codigoSeguridadAleatorio: '##########', // Type Number
  punto: '001',
  numero: '#########',
  fecha: '#########',
  tipoEmision: 1,
  tipoTransaccion: 2,
  tipoImpuesto: 1,
  moneda: 'PYG',
  cliente: {
    contribuyente: true,
    tipoOperacion: 2,
    ruc: '#############',
    razonSocial: '############',
    ciudad: 1,
    ciudadDescripcion: 'ASUNCION',
    pais: 'PRY',
    paisDescripcion: 'Paraguay',
    tipoContribuyente: 1,
    documentoTipo: 1,
    documentoNumero: '##############',
    email: '##############',
  },
  factura: {
    presencia: 1,
  },
  condicion: {
    tipo: 1,
    entregas: [],
  },
  items: [],
};

const entregasPlaceholder = {
  tipo: 1,
  monto: '###########',
  moneda: 'PYG',
  monedaDescripcion: 'Guarani',
  cambio: 0,
};

const itemPlaceholder = {
  codigo: '########TRACKING_ID',
  descripcion: '############',
  unidadMedida: 77,
  cantidad: 1,
  precioUnitario: '##########', // Type number
  ivaTipo: 1,
  ivaBase: 100,
  iva: 10,
};

export function getXmlgenPayload(
  invoiceNumber: number,
  date: Date,
  currency: string,
  exchange: number,
  billingData: UserBillingData,
  packages: ({
    salePackages: (SalePackage & { sale: Sale })[];
  } & Package)[],
  extraItems: (SaleExtraItem & { sale: Sale })[],
  deliveries: Delivery[],
) {
  const _packages = packages.map((pkg) => {
    const salePackage = pkg.salePackages[0];

    const precioUnitario =
      currency === 'PYG'
        ? parseInt((salePackage.amount * salePackage.exchange).toFixed(2))
        : parseInt(salePackage.amount.toFixed(2));

    return {
      ...itemPlaceholder,
      codigo: pkg.trackingId,
      ivaTipo: 4,
      ivaBase: 25,
      descripcion: `Paq. ${pkg.trackingId} - ${pkg.weight} kg`,
      precioUnitario,
    };
  });

  const _extraItems = extraItems.map((item) => {
    const precioUnitario =
      currency === 'PYG'
        ? parseInt((item.amount * item.sale.exchange).toFixed(2))
        : parseInt(item.amount.toFixed(2));

    return {
      ...itemPlaceholder,
      codigo: item.id,
      ivaTipo: 4,
      ivaBase: 25,
      descripcion: item.description,
      precioUnitario,
    };
  });

  const _deliveries = deliveries.map((delivery) => {
    const precioUnitario =
      currency === 'PYG'
        ? parseInt((delivery.deliveryAmount * delivery.exchange).toFixed(2))
        : parseInt(delivery.deliveryAmount.toFixed(2));

    return {
      ...itemPlaceholder,
      codigo: delivery.id,
      descripcion: delivery.description,
      precioUnitario,
    };
  });

  const items = [..._packages, ..._extraItems, ..._deliveries];
  const formattedDate = formatInTimeZone(
    date,
    'America/Asuncion',
    "yyyy-MM-dd'T'HH:mm:ss",
  );

  return {
    ...defaultData,
    moneda: currency,
    codigoSeguridadAleatorio: Math.floor(10000000 + Math.random() * 90000000),
    numero: invoiceNumber.toString().padStart(7, '0'),
    fecha: formattedDate,
    ...(currency !== 'PYG' ? { cambio: exchange } : {}),

    cliente: {
      ...defaultData.cliente,
      ruc: billingData.document,
      razonSocial: billingData.companyName,
      documentoNumero: billingData.document.split('-')[0],
      email: 'matias.acosta@vextar.lat',
    },

    condicion: {
      ...defaultData.condicion,
      entregas: [
        {
          ...entregasPlaceholder,
          moneda: currency,
          monedaDescripcion:
            currency === 'PYG' ? 'Guarani' : 'Dolar Estadounidense',
          monto: items.reduce((acc, item) => acc + item.precioUnitario, 0),
          ...(currency !== 'PYG' ? { cambio: exchange } : {}),
        },
      ],
    },

    items,
  };
}
