import { ApiProperty } from '@nestjs/swagger';

export class Cliente {
  @ApiProperty({
    example: 'IFSPLUS',
  })
  username: string;
  @ApiProperty({
    example: 'UB27779',
  })
  codigo: string;
}

export class WebhookRequest {
  @ApiProperty({
    example: 'gf5193181019676',
  })
  tracking: string;

  @ApiProperty({
    example: 'UB00001',
  })
  codigo_cliente: string;

  @ApiProperty({
    type: Cliente,
  })
  cliente?: Cliente;

  @ApiProperty({
    example: 'ACCESORIOS',
  })
  descripcion: string;

  @ApiProperty({
    example: '0.3',
  })
  peso: string;

  @ApiProperty({
    required: false,
    example: 'https://cdn.example.com/path/image.jpg',
  })
  imagen?: string | string[];

  @ApiProperty({
    required: false,
    example: 'https://cdn.example.com/path/image.jpg',
  })
  filename?: string | string[];
}
