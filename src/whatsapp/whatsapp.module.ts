import { Module } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { WhatsappController } from './whatsapp.controller';
import { HttpModule } from '@nestjs/axios';
import { DatabaseModule } from '@db/database.module';
import { WebhookService } from './services/webhook.service';

@Module({
  imports: [HttpModule, DatabaseModule],
  controllers: [WhatsappController],
  providers: [WhatsappService, WebhookService],
  exports: [WhatsappService],
})
export class WhatsappModule {}
