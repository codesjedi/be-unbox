import { ApiProperty } from '@nestjs/swagger';

class ClienteDto {
  @ApiProperty() contribuyente: boolean;
  @ApiProperty() ruc: string;
  @ApiProperty() razonSocial: string;
  @ApiProperty() nombreFantasia: string;
  @ApiProperty() tipoOperacion: number;
  @ApiProperty() direccion: string;
  @ApiProperty() numeroCasa: string;
  @ApiProperty() departamento: number;
  @ApiProperty() departamentoDescripcion: string;
  @ApiProperty() distrito: number;
  @ApiProperty() distritoDescripcion: string;
  @ApiProperty() ciudad: number;
  @ApiProperty() ciudadDescripcion: string;
  @ApiProperty() pais: string;
  @ApiProperty() paisDescripcion: string;
  @ApiProperty() tipoContribuyente: number;
  @ApiProperty() documentoTipo: number;
  @ApiProperty() documentoNumero: string;
  @ApiProperty() telefono: string;
  @ApiProperty() celular: string;
  @ApiProperty() email: string;
  @ApiProperty() codigo: string;
}

class UsuarioDto {
  @ApiProperty() documentoTipo: number;
  @ApiProperty() documentoNumero: string;
  @ApiProperty() nombre: string;
  @ApiProperty() cargo: string;
}

class FacturaInfoDto {
  @ApiProperty() presencia: number;
}

class InfoTarjetaDto {
  @ApiProperty() numero: number;
  @ApiProperty() tipo: number;
  @ApiProperty() tipoDescripcion: string;
  @ApiProperty() titular: string;
  @ApiProperty() ruc: string;
  @ApiProperty() razonSocial: string;
  @ApiProperty() medioPago: number;
  @ApiProperty() codigoAutorizacion: number;
}

class InfoChequeDto {
  @ApiProperty() numeroCheque: string;
  @ApiProperty() banco: string;
}

class EntregaDto {
  @ApiProperty() tipo: number;
  @ApiProperty() monto: string;
  @ApiProperty() moneda: string;
  @ApiProperty() monedaDescripcion: string;
  @ApiProperty() cambio: number;
  @ApiProperty({ type: InfoTarjetaDto, required: false })
  infoTarjeta?: InfoTarjetaDto;
  @ApiProperty({ type: InfoChequeDto, required: false })
  infoCheque?: InfoChequeDto;
}

class InfoCuotaDto {
  @ApiProperty() moneda: string;
  @ApiProperty() monto: number;
  @ApiProperty() vencimiento: string;
}

class CreditoDto {
  @ApiProperty() tipo: number;
  @ApiProperty() plazo: string;
  @ApiProperty() cuotas: number;
  @ApiProperty() montoEntrega: number;
  @ApiProperty({ type: [InfoCuotaDto] }) infoCuotas: InfoCuotaDto[];
}

class CondicionDto {
  @ApiProperty() tipo: number;
  @ApiProperty({ type: [EntregaDto] }) entregas: EntregaDto[];
  @ApiProperty({ type: CreditoDto }) credito: CreditoDto;
}

class ItemDto {
  @ApiProperty() codigo: string;
  @ApiProperty() descripcion: string;
  @ApiProperty() observacion: string;
  @ApiProperty() ncm: string;
  @ApiProperty() unidadMedida: number;
  @ApiProperty() cantidad: number;
  @ApiProperty() precioUnitario: number;
  @ApiProperty() cambio: number;
  @ApiProperty() ivaTipo: number;
  @ApiProperty() ivaBase: number;
  @ApiProperty() iva: number;
  @ApiProperty() lote: string;
  @ApiProperty() vencimiento: string;
  @ApiProperty() numeroSerie: string;
  @ApiProperty() numeroPedido: string;
  @ApiProperty() numeroSeguimiento: string;
}

export class FacturaDto {
  @ApiProperty() tipoDocumento: number;
  @ApiProperty() establecimiento: number;
  @ApiProperty() punto: string;
  @ApiProperty() numero: number;
  @ApiProperty() descripcion: string;
  @ApiProperty() observacion: string;
  @ApiProperty() fecha: string;
  @ApiProperty() tipoEmision: number;
  @ApiProperty() tipoTransaccion: number;
  @ApiProperty() tipoImpuesto: number;
  @ApiProperty() moneda: string;
  @ApiProperty() cliente_id: string;
  @ApiProperty() cliente_ruc: string;
  @ApiProperty() cliente_nombre: string;
  @ApiProperty({ type: ClienteDto }) cliente: ClienteDto;
  @ApiProperty({ type: UsuarioDto }) usuario: UsuarioDto;
  @ApiProperty({ type: FacturaInfoDto }) factura: FacturaInfoDto;
  @ApiProperty({ type: CondicionDto }) condicion: CondicionDto;
  @ApiProperty({ type: [ItemDto] }) items: ItemDto[];
}
