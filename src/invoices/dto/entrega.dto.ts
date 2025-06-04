import { ApiProperty } from '@nestjs/swagger';
import { MetodoPago } from './enums/condicion-entrega-tipos';

export class InfoTarjetaDto {
  @ApiProperty({ example: 0 }) numero: number;
  @ApiProperty({ example: 0 }) tipo: number;
  @ApiProperty() tipoDescripcion: string;
  @ApiProperty({ example: 'Matias Acosta' }) titular: string;
  @ApiProperty({ example: '7478938-4' }) ruc: string;
  @ApiProperty({ example: 'Matias Acosta' }) razonSocial: string;
  @ApiProperty({ example: 0 }) medioPago: number;
  @ApiProperty({ example: 0 }) codigoAutorizacion: number;
}

export class InfoChequeDto {
  @ApiProperty() numeroCheque: string;
  @ApiProperty() banco: string;
}

export class EntregaDto {
  @ApiProperty({ example: 1 }) tipo: MetodoPago;
  @ApiProperty({ example: '11000' }) monto: string;
  @ApiProperty({ example: 'PYG' }) moneda: string;
  @ApiProperty({ example: 'Guaranies' }) monedaDescripcion: string;
  @ApiProperty({ example: 0 }) cambio: number;
  @ApiProperty({ type: InfoTarjetaDto, required: false })
  infoTarjeta?: InfoTarjetaDto;
  @ApiProperty({ type: InfoChequeDto, required: false })
  infoCheque?: InfoChequeDto;
}
