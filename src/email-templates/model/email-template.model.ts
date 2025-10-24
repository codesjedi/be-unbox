import { ApiProperty } from "@nestjs/swagger";
import { EmailTemplate as DbType } from "@prisma/client";

export class EmailTemplate implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() slug: string;
  @ApiProperty() name: string;
  @ApiProperty() subject: string;
  @ApiProperty() body: string;
  @ApiProperty() isActive: boolean;

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
