export const xmlgenParams = {
  version: 150,
  ruc: '80154065-8',
  razonSocial:
    'DE generado en ambiente de prueba - sin valor comercial ni fiscal',
  nombreFantasia: 'UNBOX',
  actividadesEconomicas: [
    {
      codigo: '53100',
      descripcion: 'CORREO',
    },
    {
      codigo: '46699',
      descripcion: 'COMERCIO AL POR MAYOR DE OTROS PRODUCTOS N.C.P.',
    },
  ],
  timbradoNumero: process.env.SET_TIMBRADO,
  timbradoFecha: process.env.SET_TIMBRADO_FECHA,
  tipoContribuyente: 2,
  tipoRegimen: 8,
  establecimientos: [
    {
      codigo: '001',
      direccion: 'RIO ACARAY',
      numeroCasa: '1277',
      complementoDireccion1: 'SANTA LUCIA',
      complementoDireccion2: '',
      departamento: 1,
      departamentoDescripcion: 'CAPITAL',
      distrito: 1,
      distritoDescripcion: 'ASUNCION',
      ciudad: 1,
      ciudadDescripcion: 'ASUNCION',
      telefono: '(0981)163399',
      email: 'storcida@unbox.com.py',
      denominacion: 'Sucursal 1',
    },
  ],
};
