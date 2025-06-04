import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { InvoicesRepository } from './invoices.repository';
import { DatabaseModule } from '../database/database.module';
import { KudeService } from './kude.service';

@Module({
  controllers: [InvoicesController],
  providers: [InvoicesService, InvoicesRepository, KudeService],
  exports: [InvoicesService],
  imports: [DatabaseModule],
})
export class FacturaModule {}
