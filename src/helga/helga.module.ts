import { Module } from '@nestjs/common';
import { HelgaService } from './helga.service';
import { HelgaController } from './helga.controller';
import { HttpModule } from '@nestjs/axios';
import { WebhookService } from './webhook.service';
import { DatabaseModule } from '@db/database.module';

@Module({
  imports: [HttpModule, DatabaseModule],
  controllers: [HelgaController],
  providers: [HelgaService, WebhookService],
})
export class HelgaModule {}
