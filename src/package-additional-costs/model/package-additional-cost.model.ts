import { PackageAdditionalCost as DbType } from "@prisma/client";
import { ApiProperty } from "@nestjs/swagger";

export class PackageAdditionalCost implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() packageId: string;
  @ApiProperty() description: string;
  @ApiProperty() cost: number;
  @ApiProperty() exchange: number;

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
  @ApiProperty() createdBy: string;
}
