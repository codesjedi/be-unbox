import { ApiProperty } from "@nestjs/swagger";
import { ProviderZonePrice as DbType } from "@prisma/client";

export class DeliveryPrice implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() providerId: string;
  @ApiProperty() cityId: string;
  @ApiProperty() costPrice: number;
  @ApiProperty() salePrice: number;
}
