import { Module } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service';
import { DeliveriesController } from './deliveries.controller';

import { DeliveriesRepository } from './deliveries.repository';
import { DatabaseModule } from '@db/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [DeliveriesController],
  providers: [DeliveriesService, DeliveriesRepository],
  exports: [DeliveriesRepository, DeliveriesService],
})
export class DeliveriesModule {}
