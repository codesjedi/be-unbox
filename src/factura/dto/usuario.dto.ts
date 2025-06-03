import { ApiProperty } from '@nestjs/swagger';

export class UsuarioDto {
  @ApiProperty({ example: 1 }) documentoTipo: number;
  @ApiProperty({ example: '6694964' }) documentoNumero: string;
  @ApiProperty({ example: 'Rocio Belen Franco' }) nombre: string;
  @ApiProperty({ example: 'Recepcionista' }) cargo: string;
}
