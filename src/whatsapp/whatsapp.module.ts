import { Module } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { WhatsappController } from './whatsapp.controller';
import { HttpModule } from '@nestjs/axios';
import { DatabaseModule } from '@db/database.module';
import { WebhookService } from './services/webhook.service';
import { WhatsappRepository } from './whatsapp.repository';

@Module({
  imports: [HttpModule, DatabaseModule],
  controllers: [WhatsappController],
  providers: [WhatsappService, WebhookService, WhatsappRepository],
  exports: [WhatsappService],
})
export class WhatsappModule {}
