import { Module } from '@nestjs/common';
import { UserBillingService } from './user-billing.service';
import { UserBillingRepository } from './user-billing.repository';
import { UserBillingController } from './user-billing.controller';
import { DatabaseModule } from '@db/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [UserBillingController],
  exports: [UserBillingService],
  providers: [UserBillingService, UserBillingRepository],
})
export class UserBillingModule {}
