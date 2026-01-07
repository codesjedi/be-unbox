import { Provider as DbType } from "@prisma/client";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class Provider implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() code: string;
  @ApiProperty() normalFee: number;
  @ApiProperty() extraFee: number;
  @ApiPropertyOptional({ description: 'Dirección principal' }) addressLine1: string | null;
  @ApiPropertyOptional({ description: 'Dirección secundaria' }) addressLine2: string | null;
  @ApiPropertyOptional({ description: 'Ciudad' }) city: string | null;
  @ApiPropertyOptional({ description: 'Estado/Provincia/Región' }) state: string | null;
  @ApiPropertyOptional({ description: 'Código postal' }) zipCode: string | null;
  @ApiPropertyOptional({ description: 'País' }) country: string | null;
  @ApiPropertyOptional({ description: 'Teléfono de contacto' }) phone: string | null;
}

export class ProviderWithUserAddress extends Provider {
  @ApiProperty({ description: 'Nombre completo (calculado: {user.code} {user.fullName})' }) fullName: string;
  @ApiProperty({ description: 'Dirección secundaria (calculado: UNBOX {user.code})' }) addressLine2: string;
}
