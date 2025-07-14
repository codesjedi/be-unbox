import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { InvoicesRepository } from './invoices.repository';
import { KudeService } from './kude.service';

import { UserBillingModule } from 'src/user-billing/user-billing.module';
import { PackagesModule } from 'src/packages/packages.module';
import { DatabaseModule } from '../database/database.module';
import { SaleExtraItemsModule } from 'src/sale-extra-items/sale-extra-items.module';
import { DeliveriesModule } from 'src/deliveries/deliveries.module';

import { enablePeriodicInvoiceCheck } from './utils/check-lote-status.cron';
import { InvoiceNumberingService } from './invoices-numbering.service';
enablePeriodicInvoiceCheck();

@Module({
  controllers: [InvoicesController],
  providers: [
    InvoicesService,
    InvoicesRepository,
    KudeService,
    InvoiceNumberingService,
  ],
  exports: [InvoicesService],
  imports: [
    DatabaseModule,
    DeliveriesModule,
    UserBillingModule,
    PackagesModule,
    SaleExtraItemsModule,
  ],
})
export class FacturaModule {}
