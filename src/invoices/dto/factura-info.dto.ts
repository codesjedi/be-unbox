import { ApiProperty } from '@nestjs/swagger';

export class FacturaInfoDto {
  @ApiProperty({ example: 2 }) presencia: number;
}
