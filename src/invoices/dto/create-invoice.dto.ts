import {
  IsString,
  IsInt,
  IsISO8601,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  IsNumberString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

// Enums opcionales para claridad
enum TipoDocumento {
  FACTURA = 1,
}

enum TipoEmision {
  NORMAL = 1,
  CONTINGENCIA = 2,
}

enum TipoTransaccion {
  SERVICIO = 2,
}

enum TipoImpuesto {
  IVA = 1,
}

enum TipoCondicionPago {
  CONTADO = 1,
}

enum MetodoEntrega {
  EFECTIVO = 1,
}

export class ClienteDTO {
  @ApiProperty({ description: 'Indica si es contribuyente', example: true })
  @IsOptional()
  contribuyente: boolean;

  @ApiProperty({ description: 'Tipo de operación (1=B2B, 2=B2C)', example: 2 })
  @IsInt()
  tipoOperacion: number;

  @ApiProperty({ description: 'RUC del cliente', example: '2005001-1' })
  @IsString()
  ruc: string;

  @ApiProperty({
    description: 'Razón social del cliente',
    example: 'Marcos Adrian Jara Rodriguez',
  })
  @IsString()
  razonSocial: string;

  @ApiProperty({
    description: 'Nombre de fantasía del cliente',
    example: 'Marcos Adrian Jara Rodriguez',
  })
  @IsString()
  nombreFantasia?: string;

  @ApiProperty({
    description: 'Dirección del cliente',
    example: 'Avda Calle Segunda y Proyectada',
  })
  @IsString()
  direccion?: string;

  @ApiProperty({ description: 'Número de casa', example: '1515' })
  @IsString()
  numeroCasa?: string;

  @ApiProperty({ description: 'ID del departamento', example: 11 })
  @IsInt()
  departamento?: number;

  @ApiProperty({
    description: 'Descripción del departamento',
    example: 'ALTO PARANA',
  })
  @IsString()
  departamentoDescripcion?: string;

  @ApiProperty({ description: 'ID del distrito', example: 143 })
  @IsInt()
  distrito?: number;

  @ApiProperty({
    description: 'Descripción del distrito',
    example: 'DOMINGO MARTINEZ DE IRALA',
  })
  @IsString()
  distritoDescripcion?: string;

  @ApiProperty({ description: 'ID de la ciudad', example: 3344 })
  @IsInt()
  ciudad: number;

  @ApiProperty({
    description: 'Descripción de la ciudad',
    example: 'PASO ITA (INDIGENA)',
  })
  @IsString()
  ciudadDescripcion: string;

  @ApiProperty({ description: 'Código del país', example: 'PRY' })
  @IsString()
  pais: string;

  @ApiProperty({ description: 'Descripción del país', example: 'Paraguay' })
  @IsString()
  paisDescripcion: string;

  @ApiProperty({ description: 'Tipo de contribuyente', example: 1 })
  @IsInt()
  tipoContribuyente: number;

  @ApiProperty({ description: 'Tipo de documento', example: 1 })
  @IsInt()
  documentoTipo: number;

  @ApiProperty({ description: 'Número de documento', example: '2324234' })
  @IsString()
  documentoNumero: string;

  @ApiProperty({ description: 'Teléfono del cliente', example: '061575903' })
  @IsString()
  telefono?: string;

  @ApiProperty({ description: 'Celular del cliente', example: '0973809103' })
  @IsString()
  celular?: string;

  @ApiProperty({
    description: 'Correo electrónico del cliente',
    example: 'cliente@empresa.com, cliente@personal.com',
  })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Código interno del cliente', example: '1548' })
  @IsString()
  codigo?: string;
}

export class FacturaDTO {
  @ApiProperty({
    description: 'Tipo de presencia (1: Presencial, 2: Electrónica)',
    example: 1,
  })
  @IsInt()
  presencia: number;
}

export class EntregaDTO {
  @ApiProperty({
    description: 'Tipo de método de entrega (1: Efectivo)',
    example: 1,
  })
  @IsEnum(MetodoEntrega)
  tipo: number;

  @ApiProperty({ description: 'Monto entregado', example: 150000 })
  @IsNumberString()
  monto: number;

  @ApiProperty({ description: 'Moneda de la entrega', example: 'PYG' })
  @IsString()
  moneda: string;

  @ApiProperty({ description: 'Descripción de la moneda', example: 'Guarani' })
  @IsString()
  monedaDescripcion: string;

  @ApiProperty({ description: 'Tipo de cambio aplicado', example: 0 })
  @IsInt()
  cambio: number;
}

export class CondicionDTO {
  @ApiProperty({
    description: 'Tipo de condición (1: Contado, 2: Crédito)',
    example: 1,
  })
  @IsEnum(TipoCondicionPago)
  tipo: number;

  @ApiProperty({ type: [EntregaDTO] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EntregaDTO)
  entregas: EntregaDTO[];
}

export class ItemDTO {
  @ApiProperty({ description: 'Código del ítem', example: 'A-0012' })
  @IsString()
  codigo: string;

  @ApiProperty({
    description: 'Descripción del ítem',
    example: 'Servicio de transporte',
  })
  @IsString()
  descripcion: string;

  @ApiProperty({
    description: 'Observación adicional del ítem',
    example: 'Información adicional o complementaria sobre el producto',
  })
  @IsString()
  observacion?: string;

  @ApiProperty({ description: 'Unidad de medida', example: 77 })
  @IsInt()
  unidadMedida: number;

  @ApiProperty({ description: 'Cantidad', example: 10 })
  @IsInt()
  cantidad: number;

  @ApiProperty({ description: 'Precio unitario', example: 15000 })
  @IsInt()
  precioUnitario: number;

  @ApiProperty({ description: 'Tipo de IVA', example: 1 })
  @IsInt()
  ivaTipo: number;

  @ApiProperty({ description: 'Base del IVA', example: 100 })
  @IsInt()
  ivaBase: number;

  @ApiProperty({ description: 'Monto del IVA', example: 10 })
  @IsInt()
  iva: number;
}

export class CreateInvoiceDto {
  @ApiProperty({ description: 'Tipo de documento (1: Factura)', example: 1 })
  @IsEnum(TipoDocumento)
  tipoDocumento: number;

  @ApiProperty({
    description: 'Código del establecimiento (sucursal)',
    example: '001',
  })
  @IsString()
  establecimiento: string;

  @ApiProperty({
    description: 'Código de seguridad aleatorio (9 dígitos)',
    example: 298398,
  })
  @IsString()
  codigoSeguridadAleatorio: number;

  @ApiProperty({
    description: 'Código del punto de expedición (caja)',
    example: '001',
  })
  @IsString()
  punto: string;

  @ApiProperty({
    description: 'Número secuencial de la factura',
    example: '0000002',
  })
  @IsString()
  numero: string;

  @ApiProperty({
    description: 'Descripción general de la factura',
    example: 'Aparece en el documento',
  })
  @IsString()
  descripcion?: string;

  @ApiProperty({
    description: 'Observaciones visibles en el documento',
    example:
      'Cualquier informacion de marketing, publicidad, sorteos, promociones para el Receptor',
  })
  @IsString()
  observacion?: string;

  @ApiProperty({
    description: 'Fecha de emisión en formato ISO 8601',
    example: '2022-08-14T10:11:00',
  })
  @IsISO8601()
  fecha: string;

  @ApiProperty({
    description: 'Tipo de emisión (1: Normal, 2: Contingencia)',
    example: 1,
  })
  @IsEnum(TipoEmision)
  tipoEmision: number;

  @ApiProperty({ description: 'Tipo de transacción', example: 2 })
  @IsEnum(TipoTransaccion)
  tipoTransaccion: number;

  @ApiProperty({ description: 'Tipo de impuesto aplicado', example: 1 })
  @IsEnum(TipoImpuesto)
  tipoImpuesto: number;

  @ApiProperty({
    description: 'Código de la moneda (PYG si es guaraní)',
    example: 'PYG',
  })
  @IsString()
  moneda: string;

  @ApiProperty({ type: ClienteDTO })
  @ValidateNested()
  @Type(() => ClienteDTO)
  cliente: ClienteDTO;

  @ApiProperty({ type: FacturaDTO })
  @ValidateNested()
  @Type(() => FacturaDTO)
  factura: FacturaDTO;

  @ApiProperty({ type: CondicionDTO })
  @ValidateNested()
  @Type(() => CondicionDTO)
  condicion: CondicionDTO;

  @ApiProperty({ type: [ItemDTO] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemDTO)
  items: ItemDTO[];
}
