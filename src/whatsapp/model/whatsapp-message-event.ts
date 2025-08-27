import { ApiProperty } from '@nestjs/swagger';
import {
  WhatsappMessageEvent as DbType,
  WhatsappMessageStatus,
} from '@prisma/client';

export class WhatsappMessageEvent implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() whatsappMessageId: string;
  @ApiProperty() status: WhatsappMessageStatus;
  @ApiProperty() date: Date;
  @ApiProperty() rawWebhook: any;
}
