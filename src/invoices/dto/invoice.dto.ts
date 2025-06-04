import { ApiProperty } from '@nestjs/swagger';

import { ClienteDto } from './cliente.dto';
import { CondicionDto } from './condicion.dto';
import { FacturaInfoDto } from './factura-info.dto';
import { ItemDto } from './item.dto';
import { UsuarioDto } from './usuario.dto';

export class FacturaDto {
  @ApiProperty({ example: 1 }) tipoDocumento: number;
  @ApiProperty({ example: 1 }) establecimiento: number;
  @ApiProperty({ example: 1 }) punto: string;
  @ApiProperty({ example: 1 }) numero: number;
  @ApiProperty({ example: 'Factura de servicio' }) descripcion: string;
  @ApiProperty({ example: 'Ninguna' }) observacion: string;
  @ApiProperty({ example: '2025-06-03T10:45:29' }) fecha: Date;
  @ApiProperty({ example: 1 }) tipoEmision: number;
  @ApiProperty({ example: 1 }) tipoTransaccion: number;
  @ApiProperty({ example: 1 }) tipoImpuesto: number;
  @ApiProperty({ example: 'PYG' }) moneda: string;
  @ApiProperty({ type: ClienteDto }) cliente: ClienteDto;
  @ApiProperty({ type: UsuarioDto }) usuario: UsuarioDto;
  @ApiProperty({ type: FacturaInfoDto }) factura: FacturaInfoDto;
  @ApiProperty({ type: CondicionDto }) condicion: CondicionDto;
  @ApiProperty({ type: [ItemDto] }) items: ItemDto[];
  @ApiProperty({ type: [String] }) packageIds: string[];
}
