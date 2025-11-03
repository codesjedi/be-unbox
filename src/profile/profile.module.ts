import { Module } from '@nestjs/common';
import { ProfileBillingService } from './services/profile-billing.service';
import { ProfileController } from './profile.controller';

import { UserAddressModule } from 'src/user-address/user-address.module';
import { UserBillingModule } from 'src/user-billing/user-billing.module';
import { ProfileAddressesService } from './services/profile-addresses.service';
import { UserCityService } from './services/user-city.service';

@Module({
  imports: [UserAddressModule, UserBillingModule],
  controllers: [ProfileController],
  providers: [ProfileBillingService, ProfileAddressesService, UserCityService],
})
export class ProfileModule {}
