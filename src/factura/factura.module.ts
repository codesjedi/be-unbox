import { Module } from '@nestjs/common';
import { FacturaController } from './factura.controller';
import { FacturaService } from './factura.service';
import { FacturaRepository } from './factura.repository';
import { DatabaseModule } from '../database/database.module';

@Module({
  controllers: [FacturaController],
  providers: [FacturaService, FacturaRepository],
  exports: [FacturaService],
  imports: [DatabaseModule],
})
export class FacturaModule {}
