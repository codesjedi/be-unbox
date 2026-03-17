import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { config } from 'src/config';
import { DatabaseModule } from '@db/database.module';
import { SettingsModule } from 'src/settings/settings.module';
import { HelgaDigitacionService } from '../helga-digitacion.service';
import { ConsolidatedPackageSyncService } from '../consolidated-package-sync.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [config],
    }),
    DatabaseModule,
    SettingsModule,
  ],
  providers: [HelgaDigitacionService, ConsolidatedPackageSyncService],
  exports: [ConsolidatedPackageSyncService],
})
export class ConsolidatedPackageSyncCliModule {}
