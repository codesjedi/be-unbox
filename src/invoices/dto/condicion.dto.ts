import { ApiProperty } from '@nestjs/swagger';
import { EntregaDto } from './entrega.dto';

export class InfoCuotaDto {
  @ApiProperty() moneda: string;
  @ApiProperty({ example: 0 }) monto: number;
  @ApiProperty() vencimiento: string;
}

export class CreditoDto {
  @ApiProperty({ example: 0 }) tipo: number;
  @ApiProperty() plazo: string;
  @ApiProperty({ example: 0 }) cuotas: number;
  @ApiProperty({ example: 0 }) montoEntrega: number;
  @ApiProperty({ type: [InfoCuotaDto] }) infoCuotas: InfoCuotaDto[];
}

export class CondicionDto {
  @ApiProperty({ example: 1 }) tipo: number;
  @ApiProperty({ type: [EntregaDto] }) entregas: EntregaDto[];
  @ApiProperty({ type: CreditoDto }) credito: CreditoDto;
}
