import {
  Delivery,
  Package,
  Sale,
  SaleExtraItem,
  SalePackage,
  UserBillingData,
} from '@prisma/client';
import { formatInTimeZone } from 'date-fns-tz';
import { addDays, format } from 'date-fns'; // <-- Importado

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
  // Se elimina 'condicion' de aquí porque se generará dinámicamente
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
  descuento: 0,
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
  credito: boolean = false,
  plazo: number = 0,
  exoneratedIva: boolean = false,
) {
  let descuentoGlobal = extraItems.reduce((acc, item) => {
    if (item.amount > 0) return acc;
    const absoluteAmount = Math.abs(item.amount);

    if (currency === 'PYG') return acc + absoluteAmount * item.sale.exchange;
    return acc + absoluteAmount;
  }, 0);
  descuentoGlobal = parseInt(descuentoGlobal.toFixed(2));

  const _packages = packages.map((pkg) => {
    const salePackage = pkg.salePackages[0];

    const precioUnitario =
      currency === 'PYG'
        ? parseFloat((salePackage.amount * salePackage.exchange).toFixed(2))
        : parseFloat(salePackage.amount.toFixed(2));

    if (exoneratedIva) {
      return {
        ...itemPlaceholder,
        codigo: pkg.trackingId,
        ivaTipo: 3,
        ivaBase: 0,
        iva: 0,
        descripcion: `Paq. ${pkg.trackingId} - ${pkg.weight} kg`,
        precioUnitario,
      };
    }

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
    let precioUnitario =
      currency === 'PYG'
        ? parseFloat((item.amount * item.sale.exchange).toFixed(2))
        : parseFloat(item.amount.toFixed(2));

    let descuento = 0;
    if (precioUnitario < 0) {
      precioUnitario = Math.abs(precioUnitario);
      descuento = precioUnitario;
    }

    if (exoneratedIva) {
      return {
        ...itemPlaceholder,
        codigo: item.id,
        ivaTipo: 3,
        ivaBase: 0,
        iva: 0,
        descripcion: item.description,
        precioUnitario: precioUnitario,
        descuento,
      };
    }

    return {
      ...itemPlaceholder,
      codigo: item.id,
      ivaTipo: 4,
      ivaBase: 25,
      descripcion: item.description,
      precioUnitario: precioUnitario,
      descuento,
    };
  });

  const _deliveries = deliveries.map((delivery) => {
    const precioUnitario =
      currency === 'PYG'
        ? parseFloat((delivery.deliveryAmount * delivery.exchange).toFixed(2))
        : parseFloat(delivery.deliveryAmount.toFixed(2));

    if (exoneratedIva) {
      return {
        ...itemPlaceholder,
        codigo: delivery.id,
        ivaTipo: 3,
        ivaBase: 0,
        iva: 0,
        descripcion: delivery.description,
        precioUnitario,
      };
    }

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

  // --- INICIO LÓGICA MODIFICADA ---

  // 1. Calcular el monto total primero
  const totalAmount = items.reduce((acc, item) => {
    if (item.descuento) return acc - item.descuento;
    return acc + item.precioUnitario;
  }, 0);

  // 2. Definir la condición de pago
  let condicionPayload;

  if (credito) {
    // 2a. Es a CRÉDITO
    const safePlazo = plazo > 0 ? plazo : 30; // Usar 30 días si el plazo es 0
    const dueDate = addDays(date, safePlazo);
    const formattedDueDate = format(dueDate, 'yyyy-MM-dd');

    condicionPayload = {
      tipo: 2, // 2 = Crédito
      entregas: [], // Sin entrega inicial (0 Gs.)
      credito: {
        tipo: 1, // 1 = Pago a Plazo
        plazo: `${safePlazo} días`,
        cuotas: 1, // Solo una cuota
        montoEntrega: 0,
        infoCuotas: [
          {
            moneda: currency,
            monto: totalAmount,
            vencimiento: formattedDueDate,
          },
        ],
      },
    };
  } else {
    // 2b. Es a CONTADO (lógica original)
    condicionPayload = {
      tipo: 1, // 1 = Contado
      entregas: [
        {
          ...entregasPlaceholder,
          moneda: currency,
          monedaDescripcion:
            currency === 'PYG' ? 'Guarani' : 'Dolar Estadounidense',
          monto: totalAmount,
          ...(currency !== 'PYG' ? { cambio: exchange } : {}),
        },
      ],
    };
  }

  // --- FIN LÓGICA MODIFICADA ---

  return {
    ...defaultData,
    descuentoGlobal,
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

    condicion: condicionPayload, // <-- Payload dinámico asignado aquí

    items,
  };
}
