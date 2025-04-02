import { Module } from '@nestjs/common';
import { ProfileBillingService } from './profile.service';
import { ProfileController } from './profile.controller';

import { UserAddressModule } from 'src/user-address/user-address.module';
import { UserBillingModule } from 'src/user-billing/user-billing.module';

@Module({
  imports: [UserAddressModule, UserBillingModule],
  controllers: [ProfileController],
  providers: [ProfileBillingService],
})
export class ProfileModule {}
