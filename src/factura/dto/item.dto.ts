import { ApiProperty } from '@nestjs/swagger';
import { UnidadMedida } from './enums/items-unidad-medida';

export class ItemDto {
  @ApiProperty() codigo: string;
  @ApiProperty() descripcion: string;
  @ApiProperty() observacion: string;
  @ApiProperty() ncm: string;
  @ApiProperty({ example: 77 }) unidadMedida: UnidadMedida;
  @ApiProperty({ example: 1 }) cantidad: number;
  @ApiProperty({ example: 0 }) precioUnitario: number;
  @ApiProperty({ example: 0 }) cambio: number;
  @ApiProperty({ example: 1 }) ivaTipo: number;
  @ApiProperty({ example: 100 }) ivaBase: number;
  @ApiProperty({ example: 10 }) iva: number;
  @ApiProperty() lote: string;
  @ApiProperty() vencimiento: string;
  @ApiProperty() numeroSerie: string;
  @ApiProperty() numeroPedido: string;
  @ApiProperty() numeroSeguimiento: string;
}
