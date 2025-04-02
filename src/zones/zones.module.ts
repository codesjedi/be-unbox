import { Module } from '@nestjs/common';
import { ZonesService } from './zones.service';
import { ZonesController } from './zones.controller';
import { ZonesRepository } from './zones.repository';
import { DatabaseModule } from '@db/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [ZonesController],
  providers: [ZonesService, ZonesRepository],
})
export class ZonesModule {}
