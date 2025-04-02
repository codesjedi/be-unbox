import { Injectable } from '@nestjs/common';
import { OmitType } from '@nestjs/swagger';
import { UserAddressService } from 'src/user-address/user-address.service';
import { CreateUserBillingDto } from 'src/user-billing/dto/create-user-billing.dto';
import { UserBillingService } from 'src/user-billing/user-billing.service';
import { CreateBillingFromProfileDto } from './dto/billing.types';

@Injectable()
export class ProfileService {
  constructor(
    private userAddressService: UserAddressService,
    private userBillingService: UserBillingService,
  ) {}

  getUserBillings(userId: string) {
    return this.userBillingService.findByUser(userId);
  }

  createBilling(payload: CreateBillingFromProfileDto, userId: string) {
    return this.userBillingService.create({ ...payload, userId });
  }
}
