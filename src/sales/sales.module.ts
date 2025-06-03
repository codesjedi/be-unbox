import { Module } from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesRepository } from './sales.repository';
import { SalesController } from './sales.controller';
import { DatabaseModule } from '@db/database.module';
import { DeliveriesModule } from 'src/deliveries/deliveries.module';

@Module({
  imports: [DatabaseModule, DeliveriesModule],
  controllers: [SalesController],
  providers: [SalesService, SalesRepository],
})
export class SalesModule {}
