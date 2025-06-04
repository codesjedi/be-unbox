import { ApiProperty } from '@nestjs/swagger';

export class ClienteDto {
  @ApiProperty({ example: true }) contribuyente: boolean;
  @ApiProperty({ example: '7478938-4' }) ruc: string;
  @ApiProperty({ example: 'Matias Acosta' }) razonSocial: string;
  @ApiProperty({ example: 'Matias Acosta' }) nombreFantasia: string;
  @ApiProperty({ example: 1 }) tipoOperacion: number;
  @ApiProperty({ example: 'Nuestra sra de la asuncion casi florencia' })
  direccion: string;
  @ApiProperty({ example: '679' }) numeroCasa: string;
  @ApiProperty({ example: 0 }) departamento: number;
  @ApiProperty({ example: 'Asuncion' }) departamentoDescripcion: string;
  @ApiProperty({ example: 0 }) distrito: number;
  @ApiProperty({ example: 'Asuncion' }) distritoDescripcion: string;
  @ApiProperty({ example: 1 }) ciudad: number;
  @ApiProperty({ example: 'Asuncion' }) ciudadDescripcion: string;
  @ApiProperty({ example: 'PRY' }) pais: string;
  @ApiProperty({ example: 'Paraguay' }) paisDescripcion: string;
  @ApiProperty({ example: 1 }) tipoContribuyente: number;
  @ApiProperty({ example: 1 }) documentoTipo: number;
  @ApiProperty({ example: '7478938' }) documentoNumero: string;
  @ApiProperty({ example: '595994633973' }) telefono: string;
  @ApiProperty({ example: '595994633973' }) celular: string;
  @ApiProperty({ example: 'matdj31@gmail.com' }) email: string;
  @ApiProperty({ example: '001' }) codigo: string;
}
