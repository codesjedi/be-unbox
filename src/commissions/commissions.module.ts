import { Module } from '@nestjs/common';
import { DatabaseModule } from '@db/database.module';
import { CommissionsController } from './commissions.controller';
import { CommissionsRepository } from './commissions.repository';
import { CommissionsService } from './commissions.service';

@Module({
  imports: [DatabaseModule],
  controllers: [CommissionsController],
  providers: [CommissionsRepository, CommissionsService],
  exports: [CommissionsService],
})
export class CommissionsModule {}
