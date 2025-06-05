import { Module } from '@nestjs/common';

import { DatabaseModule } from '@db/database.module';
import { SaleExtraItemsService } from './sale-extra-items.service';
import { SaleExtraItemsRepository } from './sale-extra-items.repository';

@Module({
  imports: [DatabaseModule],
  providers: [SaleExtraItemsService, SaleExtraItemsRepository],
  exports: [SaleExtraItemsService],
})
export class SaleExtraItemsModule {}
