import { Module } from '@nestjs/common';
import { ProfileBillingService } from './services/profile-billing.service';
import { ProfileController } from './profile.controller';

import { UserAddressModule } from 'src/user-address/user-address.module';
import { UserBillingModule } from 'src/user-billing/user-billing.module';
import { ProfileAddressesService } from './services/profile-addresses.service';
import { UserCityService } from './services/user-city.service';
import { ProfileAutoDeliveryService } from './services/profile-auto-delivery.service';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [UserAddressModule, UserBillingModule, UsersModule],
  controllers: [ProfileController],
  providers: [
    ProfileBillingService,
    ProfileAddressesService,
    UserCityService,
    ProfileAutoDeliveryService,
  ],
})
export class ProfileModule {}
