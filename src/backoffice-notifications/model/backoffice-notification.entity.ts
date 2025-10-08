import { ApiProperty } from "@nestjs/swagger";
import { BackofficeNotifications as DbType } from "@prisma/client";
import { JsonValue } from "@prisma/client/runtime/library";

export class BackofficeDetail {
  @ApiProperty() label: string;
  @ApiProperty() value: string;
}

export class BackofficeNotification implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() message: string;
  @ApiProperty() type: string;
  @ApiProperty() isRead: boolean;
  @ApiProperty() userId: string;

  @ApiProperty() detailsPath: string;
  @ApiProperty({ type: BackofficeDetail, isArray: true }) detail: JsonValue[]

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
