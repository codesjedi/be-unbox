export const mockData: any = {
  tipoDocumento: 1, // factura
  establecimiento: '001', // sucursal
  codigoSeguridadAleatorio: '298398', // 9 digitos aleatorios generados por nuestro sistema
  punto: '001', // caja de sucursal, solo una
  numero: '0000002', // empieza con 1, sacar de la ultima factura de bd
  descripcion: 'Aparece en el documento',
  observacion:
    'Cualquier informacion de marketing, publicidad, sorteos, promociones para el Receptor',
  fecha: new Date().toISOString().split('.')[0], // formato: '2022-08-14T10:11:00',
  tipoEmision: 1, // Normal, 2 contingencia
  tipoTransaccion: 2, // Tipo de transacción para el emisor  1= Venta de mercadería 2= Prestación de servicios  3= Mixto (Venta de mercadería y servicios)  4= Venta de activo fijo 5= Venta de divisas 6= Compra de divisas 7= Promoción o entrega de muestras 8= Donación 9= Anticipo 10= Compra de productos 11= Compra de servicios 12= Venta de crédito fiscal 13=Muestras médicas (Art. 3 RG 24/2014)
  tipoImpuesto: 1, // 1= “IVA”  2= “ISC”  3= “Renta” 4= “Ninguno” 5= “IVA – Renta”
  moneda: 'PYG', // si PYG no se envia tipo de cambio
  // condicionAnticipo: 1,
  // condicionTipoCambio: 1,
  // descuentoGlobal: 0,
  // anticipoGlobal: 0,
  // cambio: 8000,
  cliente: {
    // TODO: sacar datos del cliente de la SET
    contribuyente: true,
    tipoOperacion: 2, // B2C
    ruc: '2005001-1',
    razonSocial: 'Marcos Adrian Jara Rodriguez',
    nombreFantasia: 'Marcos Adrian Jara Rodriguez',
    direccion: 'Avda Calle Segunda y Proyectada',
    numeroCasa: '1515',
    departamento: 11,
    departamentoDescripcion: 'ALTO PARANA',
    distrito: 143,
    distritoDescripcion: 'DOMINGO MARTINEZ DE IRALA',
    ciudad: 3344,
    ciudadDescripcion: 'PASO ITA (INDIGENA)',
    pais: 'PRY',
    paisDescripcion: 'Paraguay',
    tipoContribuyente: 1,
    documentoTipo: 1,
    documentoNumero: '2324234',
    telefono: '061575903',
    celular: '0973809103',
    email: 'cliente@empresa.com, cliente@personal.com',
    codigo: '1548',
  },
  // usuario: { // cajero
  //   documentoTipo: 1,
  //   documentoNumero: '157264',
  //   nombre: 'Marcos Jara',
  //   cargo: 'Vendedor',
  // },
  factura: {
    presencia: 1, // 1: Presencial, 2 electrónica
    // fechaEnvio: '2023-10-21',
  },
  condicion: {
    tipo: 1, // 1: Contado, 2: Crédito
    entregas: [
      {
        tipo: 1, // 1: Efectivo, 2: Cheque, 3: Tarjeta de crédito, 4: Tarjeta de débito, 5: Transferencia
        monto: '150000',
        moneda: 'PYG',
        monedaDescripcion: 'Guarani',
        cambio: 0,
      },
      // {
      //   tipo: 3,
      //   monto: '150000',
      //   moneda: 'PYG',
      //   cambio: 0,
      //   infoTarjeta: {
      //     tipo: 1,
      //     tipoDescripcion: 'Dinelco',
      //     titular: 'Marcos Jara',
      //     ruc: '6969549654-1',
      //     razonSocial: 'Bancard',
      //     medioPago: 1,
      //     codigoAutorizacion: 232524234,
      //   },
      // },
      // {
      //   tipo: 2,
      //   monto: '150000',
      //   moneda: 'PYG',
      //   cambio: 0,
      //   infoCheque: {
      //     numeroCheque: '32323232',
      //     banco: 'Sudameris',
      //   },
      // },
    ],
    // credito: {
    //   tipo: 1,
    //   plazo: '30 días',
    //   cuotas: 2,
    //   montoEntrega: 1500000.0,
    //   infoCuotas: [
    //     {
    //       moneda: 'PYG',
    //       monto: 800000.0,
    //       vencimiento: '2021-10-30',
    //     },
    //     {
    //       moneda: 'PYG',
    //       monto: 800000.0,
    //       vencimiento: '2021-11-30',
    //     },
    //   ],
    // },
  },
  items: [
    // mapear items de factura - pag 85
    {
      codigo: 'A-0012', // max len 20, ID unico del servicio randmizado, puede ser trackign
      descripcion: 'Servicio de transporte',
      observacion: 'Información adicional o complementaria sobre el producto',
      unidadMedida: 77, // u 86 para gramos
      cantidad: 10, // 1-10p(0-4)
      precioUnitario: 15000,
      ivaTipo: 1,
      ivaBase: 100,
      iva: 10,
    },
  ],
};
