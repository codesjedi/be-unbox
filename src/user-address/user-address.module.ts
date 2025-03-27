import { Module } from '@nestjs/common';
import { UserAddressService } from './user-address.service';
import { UserAddressRepository } from './user-address.repository';
import { UserAddressController } from './user-address.controller';
import { DatabaseModule } from '@db/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [UserAddressController],
  providers: [UserAddressService, UserAddressRepository],
})
export class UserAddressModule {}
