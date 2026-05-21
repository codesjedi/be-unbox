import { Module } from '@nestjs/common';
import { HelgaService } from './helga.service';
import { HelgaController } from './helga.controller';
import { HttpModule } from '@nestjs/axios';
import { WebhookService } from './webhook.service';
import { DatabaseModule } from '@db/database.module';
import { ManualService } from './manual.service';
import { HelgaAuthService } from './helga-auth.service';
import { HelgaApiService } from './helga-api.service';
import { HelgaDigitacionService } from './helga-digitacion.service';
import { HelgaImageSyncService } from './helga-image-sync.service';
import { PackageImagesModule } from 'src/package-images/package-images.module';
import { ConsolidatedPackageSyncService } from './consolidated-package-sync.service';
import { HelgaWebhookAuditService } from './helga-webhook-audit.service';

@Module({
  imports: [HttpModule, DatabaseModule, PackageImagesModule],
  controllers: [HelgaController],
  providers: [
    HelgaService,
    HelgaAuthService,
    HelgaApiService,
    HelgaDigitacionService,
    ConsolidatedPackageSyncService,
    HelgaImageSyncService,
    HelgaWebhookAuditService,
    WebhookService,
    ManualService,
  ],
  exports: [HelgaImageSyncService, ConsolidatedPackageSyncService, HelgaWebhookAuditService],
})
export class HelgaModule {}
