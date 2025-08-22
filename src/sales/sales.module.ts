import { Module } from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesRepository } from './sales.repository';
import { SalesController } from './sales.controller';
import { DatabaseModule } from '@db/database.module';
import { DeliveriesModule } from 'src/deliveries/deliveries.module';
import { PackagesModule } from 'src/packages/packages.module';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [DatabaseModule, DeliveriesModule, PackagesModule, AuthModule],
  controllers: [SalesController],
  providers: [SalesService, SalesRepository],
})
export class SalesModule {}
