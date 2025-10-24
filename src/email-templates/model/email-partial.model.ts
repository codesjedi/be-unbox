import { EmailPartial as DbType } from "@prisma/client";
import { ApiProperty } from "@nestjs/swagger";

export class EmailPartial implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() key: string;
  @ApiProperty() content: string
  @ApiProperty() updatedAt: Date
}
