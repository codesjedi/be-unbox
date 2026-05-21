import { Module } from '@nestjs/common';
import { PackagesService } from './packages.service';
import { PackagesController } from './packages.controller';
import { PackagesRepository } from './packages.repository';
import { DatabaseModule } from '@db/database.module';
import { WhatsappModule } from 'src/whatsapp/whatsapp.module';
import { periodicMoveOldPackagesToAbandoned } from './utils/abandoned-packages.cron';
import {
  periodicStorageCostCalculator,
  calculateStorageCosts,
} from './utils/additional-cost-in-deposit.cron';
import { periodicLongDepositNotifier } from './utils/long-deposit-notification.cron';
import { CommissionsModule } from 'src/commissions/commissions.module';
import { HelgaModule } from 'src/helga/helga.module';

periodicMoveOldPackagesToAbandoned();
periodicStorageCostCalculator();
periodicLongDepositNotifier();

calculateStorageCosts();

@Module({
  imports: [DatabaseModule, WhatsappModule, CommissionsModule, HelgaModule],
  controllers: [PackagesController],
  providers: [PackagesService, PackagesRepository],
  exports: [PackagesService],
})
export class PackagesModule { }
