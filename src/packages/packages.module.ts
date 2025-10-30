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

periodicMoveOldPackagesToAbandoned();
periodicStorageCostCalculator();

calculateStorageCosts();

@Module({
  imports: [DatabaseModule, WhatsappModule],
  controllers: [PackagesController],
  providers: [PackagesService, PackagesRepository],
  exports: [PackagesService],
})
export class PackagesModule {}
