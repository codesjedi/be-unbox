import { ApiProperty } from '@nestjs/swagger';
import {
  WhatsappMessage as DbType,
  WhatsappMessageStatus,
} from '@prisma/client';
import { User } from 'src/users/model/user.model';
import { WhatsappMessageEvent } from './whatsapp-message-event';

import { JsonValue } from '@prisma/client/runtime/library';

export class WhatsappMessage implements DbType {
  @ApiProperty() id: string;
  @ApiProperty() wamid: string;
  @ApiProperty() templateName: string;
  @ApiProperty() recipientNumber: string;

  @ApiProperty() userId: string;
  @ApiProperty() status: WhatsappMessageStatus;
  @ApiProperty() components: JsonValue;
  @ApiProperty() initialApiResponse: JsonValue;

  @ApiProperty() user: User;
  @ApiProperty() events: WhatsappMessageEvent[];
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
